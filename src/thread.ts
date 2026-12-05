import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseLedger, sanitizeBody, withLock, type LedgerItem } from "./ledger.js";
import { withMongoLedger } from "./mongo.js";
import { loadStorageConfig } from "./storage.js";
import { getDecisionRecord } from "./decisionLedger.js";
import { commitsMentioning } from "./git.js";

// The shared objective and the agents' conversation thread.
//
// These are what make coordo useful when several agents run inside ONE tool
// (two Claude agents, or architect/builder/reviewer roles): every agent sees the
// same goal, they deliberate in a thread that outlives any single session or
// context compaction, and `coordo trail` later shows why a task went the way it did.
//
// Git/Markdown mode keeps them in their own files, NOT in ledger.md: older coordo
// versions rewrite ledger.md and drop sections they don't know, which would erase
// the conversation. .coordo/thread.md is append-only, so git merges it cleanly.
// Mongo mode uses the ledger_messages collection and the ledgers document.

export interface ThreadMessage {
  at: string;
  from: string;
  on?: string; // TASK-### or DEC-### the message is about
  kind: "message" | "objective";
  text: string;
}

export interface Objective {
  text: string;
  setBy: string;
  setAt: string;
}

const ITEM_ID = /^(TASK|DEC)-\d+$/;
const THREAD_HEADER = /^###\s+(\S+)\s+(.*)$/;
const THREAD_INTRO = `# Coordo Thread

> Append-only conversation between the agents on this project. Write with \`coordo say\`, read with \`coordo thread\`.
> Commit it with the ledger: it is the durable record of what was discussed and why.
`;

const now = () => new Date().toISOString().slice(0, 19) + "Z";
const threadPath = (root: string) => path.join(root, ".coordo", "thread.md");
const objectivePath = (root: string) => path.join(root, ".coordo", "objective.md");

function assertItemId(id: string): void {
  if (!ITEM_ID.test(id)) throw new Error(`'${id}' is not a task or decision id (expected e.g. TASK-007 or DEC-002).`);
}

function ensureCoordoDir(root: string): void {
  const dir = path.join(root, ".coordo");
  if (!existsSync(dir)) throw new Error(`No .coordo directory at ${root}. Run 'coordo init' first.`);
}

// ---- Git/Markdown storage ----

function serializeMessage(m: ThreadMessage): string {
  const tags = [`from:${m.from}`, ...(m.on ? [`on:${m.on}`] : []), `kind:${m.kind}`];
  return `### ${m.at} ${tags.join(" ")}\n${sanitizeBody(m.text)}\n\n`;
}

export function parseThreadFile(content: string): ThreadMessage[] {
  const messages: ThreadMessage[] = [];
  let current: ThreadMessage | null = null;
  let body: string[] = [];
  const flush = () => {
    if (current) messages.push({ ...current, text: body.join("\n").trim() });
    current = null;
    body = [];
  };
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(THREAD_HEADER);
    if (match) {
      flush();
      const tags: Record<string, string> = {};
      for (const tag of match[2].split(/\s+/)) {
        const i = tag.indexOf(":");
        if (i > 0) tags[tag.slice(0, i)] = tag.slice(i + 1);
      }
      current = {
        at: match[1],
        from: tags.from ?? "unknown",
        ...(tags.on ? { on: tags.on } : {}),
        kind: tags.kind === "objective" ? "objective" : "message",
        text: "",
      };
    } else if (current) {
      body.push(line);
    }
  }
  flush();
  return messages;
}

function appendGitMessage(root: string, message: ThreadMessage): void {
  ensureCoordoDir(root);
  withLock(root, () => {
    const file = threadPath(root);
    if (!existsSync(file)) writeFileSync(file, THREAD_INTRO + "\n", "utf-8");
    appendFileSync(file, serializeMessage(message), "utf-8");
  });
}

function readGitMessages(root: string): ThreadMessage[] {
  const file = threadPath(root);
  return existsSync(file) ? parseThreadFile(readFileSync(file, "utf-8")) : [];
}

function writeGitObjective(root: string, objective: Objective): void {
  ensureCoordoDir(root);
  writeFileSync(
    objectivePath(root),
    `# Objective\nset-by:${objective.setBy} set-at:${objective.setAt}\n\n${sanitizeBody(objective.text)}\n`,
    "utf-8"
  );
}

function readGitObjective(root: string): Objective | null {
  const file = objectivePath(root);
  if (!existsSync(file)) return null;
  const lines = readFileSync(file, "utf-8").split(/\r?\n/);
  const meta = Object.fromEntries((lines[1] ?? "").split(/\s+/).map((t) => [t.slice(0, t.indexOf(":")), t.slice(t.indexOf(":") + 1)]));
  const text = lines.slice(2).join("\n").trim();
  return text ? { text, setBy: meta["set-by"] ?? "unknown", setAt: meta["set-at"] ?? "" } : null;
}

// ---- Public API (backend-neutral) ----

export async function say(root: string, text: string, from: string, on?: string): Promise<ThreadMessage> {
  if (!text.trim()) throw new Error("Message is empty.");
  if (on) assertItemId(on);
  const message: ThreadMessage = { at: now(), from, ...(on ? { on } : {}), kind: "message", text: text.trim() };
  const storage = loadStorageConfig(root);
  if (storage.backend === "mongo") await withMongoLedger(storage.ledgerId, (store) => store.addMessage(message));
  else appendGitMessage(root, message);
  return message;
}

export async function readThread(root: string, on?: string): Promise<ThreadMessage[]> {
  if (on) assertItemId(on);
  const storage = loadStorageConfig(root);
  const all = storage.backend === "mongo"
    ? await withMongoLedger(storage.ledgerId, (store) => store.listMessages(on))
    : readGitMessages(root);
  return on ? all.filter((m) => m.on === on) : all;
}

// Setting the objective also posts it to the thread, so the history of how the
// goal changed stays in the conversation record.
export async function setObjective(root: string, text: string, setBy: string): Promise<Objective> {
  if (!text.trim()) throw new Error("Objective is empty.");
  const objective: Objective = { text: text.trim(), setBy, setAt: now() };
  const message: ThreadMessage = { at: objective.setAt, from: setBy, kind: "objective", text: `Objective set: ${objective.text}` };
  const storage = loadStorageConfig(root);
  if (storage.backend === "mongo") {
    await withMongoLedger(storage.ledgerId, async (store) => {
      await store.setObjective(objective);
      await store.addMessage(message);
    });
  } else {
    writeGitObjective(root, objective);
    appendGitMessage(root, message);
  }
  return objective;
}

export async function getObjective(root: string): Promise<Objective | null> {
  const storage = loadStorageConfig(root);
  if (storage.backend === "mongo") return withMongoLedger(storage.ledgerId, (store) => store.getObjective());
  return readGitObjective(root);
}

// Objective and thread in one round trip, for `coordo status`.
export async function getCollaboration(root: string): Promise<{ objective: Objective | null; messages: ThreadMessage[] }> {
  const storage = loadStorageConfig(root);
  if (storage.backend === "mongo") {
    return withMongoLedger(storage.ledgerId, async (store) => ({ objective: await store.getObjective(), messages: await store.listMessages() }));
  }
  return { objective: readGitObjective(root), messages: readGitMessages(root) };
}

// ---- Formatting ----

export function formatMessage(m: ThreadMessage): string {
  const about = m.on ? ` on ${m.on}` : "";
  const label = m.kind === "objective" ? "🎯 " : "";
  const [first, ...rest] = m.text.split("\n");
  return `[${m.at.replace("T", " ").replace(/:\d\dZ$/, "Z")}] ${m.from}${about}: ${label}${first}${rest.map((l) => `\n    ${l}`).join("")}`;
}

export function formatObjective(objective: Objective | null): string {
  return objective
    ? `🎯 Objective: ${objective.text}\n   (set by ${objective.setBy}, ${objective.setAt})`
    : `🎯 No objective set. Set one with: coordo objective set "<what this team is trying to achieve>" --as <you>`;
}

// Everything that explains a task or decision: the objective, the item itself
// (with its done note or answer), the discussion about it, the decisions that
// mention it with their deliberation, and the commits that reference it.
export async function buildTrail(root: string, id: string): Promise<string> {
  assertItemId(id);
  const ledger = await parseLedger(root);
  const all: LedgerItem[] = [...ledger.decisionsNeeded, ...ledger.tasks, ...ledger.resolvedLog];
  const item = all.find((i) => i.id === id);
  const { objective, messages } = await getCollaboration(root);
  if (!item && !messages.some((m) => m.on === id)) throw new Error(`${id} not found on the ledger or in the thread.`);

  const out: string[] = [`=== Trail for ${id} ===`, "", formatObjective(objective), ""];
  if (item) {
    out.push(`📌 ${item.id}  status:${item.status}  from:${item.from}  to:${item.to}  opened:${item.opened}`, item.body, "");
  }

  const discussion = messages.filter((m) => m.on === id);
  out.push(`💬 Discussion (${discussion.length})`);
  out.push(...(discussion.length ? discussion.map(formatMessage) : ["  none yet. Agents add to it with: coordo say \"...\" --on " + id + " --as <you>"]), "");

  const mentionsId = new RegExp(`\\b${id}\\b`);
  const related = all.filter((d) => d.id.startsWith("DEC-") && d.id !== id && mentionsId.test(d.body));
  out.push(`⚖️  Related decisions (${related.length})`);
  for (const d of related) {
    out.push(`  ${d.id} [${d.status}] ${d.body.split("\n")[0]}`);
    for (const turn of getDecisionRecord(root, d.id)?.deliberation ?? []) {
      out.push(`    - ${turn.speaker}${turn.role ? ` (${turn.role})` : ""}: ${turn.message.split("\n")[0]}`);
    }
  }
  if (id.startsWith("DEC-")) {
    for (const turn of getDecisionRecord(root, id)?.deliberation ?? []) {
      out.push(`  - ${turn.speaker}${turn.role ? ` (${turn.role})` : ""}: ${turn.message.split("\n")[0]}`);
    }
  }
  if (!related.length && !id.startsWith("DEC-")) out.push("  none");
  out.push("");

  const commits = commitsMentioning(root, id);
  out.push(`🔀 Commits (${commits.length})`, ...(commits.length ? commits.map((c) => `  ${c}`) : ["  none"]));
  return out.join("\n");
}
