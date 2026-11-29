import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, GitBranch, Database, Check, Circle } from 'lucide-react';

// One sample task shown in each storage mode. Formats mirror the CLI:
// serializeItem in src/ledger.ts and MongoLedgerStore in src/mongo.ts.
// Each line is [text, changed]; `changed` highlights what opening or closing the task altered.

const OPENED = '2026-11-30T10:00Z';
const BODY = 'Add CSV export to src/export.ts. Done when npm test passes.';
const NOTE = '**Done Note (2026-11-30T11:42Z):** Added export.ts + 6 tests; npm test passes.';

const MARKDOWN = {
  open: [
    ['# Coordo Ledger'], [''],
    ['## Decisions Needed'], [''],
    ['## Tasks'], [''],
    [`### [TASK-007] status:open from:claude to:codex opened:${OPENED}`, true],
    [BODY, true], [''],
    ['## Resolved / Log'],
  ],
  done: [
    ['# Coordo Ledger'], [''],
    ['## Decisions Needed'], [''],
    ['## Tasks'], [''],
    ['## Resolved / Log'], [''],
    [`### [TASK-007] status:done from:claude to:codex opened:${OPENED}`, true],
    [BODY], [''],
    [NOTE, true],
  ],
};

const GIT = {
  open: [
    ['$ git log --oneline'],
    ['3e5a0c4 TASK-007: claim CSV export (ledger.md)', true],
    ['9d1f2b8 Add settings page'], [''],
    ['$ git push'],
    ['# teammates pull and see TASK-007 claimed'],
  ],
  done: [
    ['$ git log --oneline'],
    ['8b2d710 TASK-007: add CSV export', true],
    ['3e5a0c4 TASK-007: claim CSV export (ledger.md)'],
    ['9d1f2b8 Add settings page'], [''],
    ['$ git show --stat 8b2d710'],
    [' .coordo/ledger.md    |  5 +++--', true],
    [' src/export.ts        | 48 ++++++++', true],
    [' tests/export.test.ts | 31 +++++', true], [''],
    ['$ coordo digest --as claude'],
    ['# commits since claude\'s last checkpoint, ready to review'],
  ],
};

const mongoDoc = (done) => [
  ['// .coordo/config.json'],
  ['{ "backend": "mongo", "ledgerId": "my-team" }'], [''],
  ['// collection: ledger_items'],
  ['{'],
  ['  "ledgerId": "my-team",'],
  [`  "section": "${done ? 'resolved' : 'tasks'}",`, true],
  ['  "entryKey": "tasks:TASK-007",'],
  [`  "order": ${done ? 31 : 12},`, true],
  ['  "id": "TASK-007",'],
  [`  "status": "${done ? 'done' : 'open'}",`, true],
  ['  "from": "claude",'],
  ['  "to": "codex",'],
  [`  "opened": "${OPENED}",`],
  [`  "metadata": { "status": "${done ? 'done' : 'open'}", "from": "claude", ... },`, done],
  [`  "body": "${BODY}${done ? '\\n\\n**Done Note (2026-11-30T11:42Z):** ...' : ''}"`, done],
  ['}'],
];

const MODES = {
  Markdown: {
    icon: FileText,
    where: '.coordo/ledger.md',
    sample: (s) => MARKDOWN[s],
    points: [
      'A plain text file in your project. Agents and people can read it, and any editor can open it.',
      'Every task is one header line plus its description. Closing a task moves it to Resolved / Log with a dated note.',
      'Start here: no accounts, no server, nothing to configure.',
    ],
  },
  Git: {
    icon: GitBranch,
    where: 'ledger.md, committed with your code',
    sample: (s) => GIT[s],
    points: [
      'The same file, versioned in your repository. Push and pull share it with every agent and teammate.',
      'Claims and results land in commits named after the task, so history doubles as the audit trail.',
      'coordo digest shows each agent the commits since its last checkpoint. Checkpoints live in the git-ignored .coordo/state.json.',
    ],
  },
  MongoDB: {
    icon: Database,
    where: 'your own MongoDB database',
    sample: (s) => mongoDoc(s === 'done'),
    points: [
      'Opt in per project with .coordo/config.json. One ledger can serve several repositories and machines.',
      'Three collections: ledgers (one per ledgerId), ledger_items (one document per task or decision) and ledger_counters (the next TASK and DEC numbers).',
      'ledger.md becomes a read-only archive. Credentials stay in ~/.config/coordo/mongo.env, never in the repo.',
    ],
  },
};

export function LedgerFormats({ storage, setStorage }) {
  const [state, setState] = useState('open');
  const mode = MODES[storage];
  const lines = mode.sample(state);
  return (
    <section id="ledger-formats" className="formats" aria-labelledby="formats-title">
      <div className="section-intro">
        <div>
          <span className="kicker">UNDER THE HOOD</span>
          <h2 id="formats-title">One task. Three homes.</h2>
        </div>
        <p>The same task, stored the way<br />your project prefers.</p>
      </div>
      <div className="glass formats-panel">
        <div className="formats-controls">
          <div className="segmented formats-modes" role="group" aria-label="Ledger storage">
            {Object.entries(MODES).map(([name, { icon: Icon }]) => (
              <button key={name} aria-pressed={storage === name} onClick={() => setStorage(name)}>
                {storage === name && <motion.span layoutId="formats-pill" className="selected-pill" />}
                <span><Icon size={13} /> {name}</span>
              </button>
            ))}
          </div>
          <div className="segmented formats-state" role="group" aria-label="Task state">
            {[['open', 'Open', Circle], ['done', 'After task done', Check]].map(([key, label, Icon]) => (
              <button key={key} aria-pressed={state === key} onClick={() => setState(key)}>
                {state === key && <motion.span layoutId="state-pill" className="selected-pill" />}
                <span><Icon size={12} /> {label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="formats-body">
          <div className="formats-code">
            <div className="formats-file"><span className="small-dot" /> {mode.where}</div>
            <AnimatePresence mode="wait">
              <motion.pre
                key={storage + state}
                tabIndex={0}
                aria-label={`${storage} sample, task ${state}`}
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              >
                {lines.map(([text, changed], i) => (
                  <span key={i} className={changed ? 'line changed' : 'line'}>{text || ' '}</span>
                ))}
              </motion.pre>
            </AnimatePresence>
            <span className="formats-legend"><span className="legend-swatch" /> what changes when the task is {state === 'open' ? 'opened' : 'closed'}</span>
          </div>
          <ul className="formats-points">
            {mode.points.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
