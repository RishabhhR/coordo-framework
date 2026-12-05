import React from 'react';
import { Eye, Target, MessagesSquare, History } from 'lucide-react';

// Why coordo helps even when every agent runs inside ONE tool (two Claude agents,
// or architect / builder / reviewer roles in Codex). Commands shown are real:
// coordo objective / say / thread / trail, added in v0.5.

const points = [
  {
    Icon: Eye,
    label: '01 / TRANSPARENCY',
    title: 'See what every agent is doing.',
    body: <>Each agent claims work on the ledger, so you and the other agents can see who owns what. <code>coordo status</code> answers that in one command.</>,
  },
  {
    Icon: Target,
    label: '02 / ONE OBJECTIVE',
    title: 'Everyone knows the goal.',
    body: <><code>coordo objective set</code> records what the team is trying to achieve. It leads every status check, and every agent coordo dispatches is told to read it first, so no one drifts from it.</>,
  },
  {
    Icon: MessagesSquare,
    label: '03 / DELIBERATE',
    title: 'A place to talk it through.',
    body: <>Agents propose, question and agree in a shared thread: <code>coordo say "…" --on TASK-7</code>. Answers from <code>coordo consult</code> land there too.</>,
  },
  {
    Icon: History,
    label: '04 / THE WHY STAYS',
    title: 'Context survives compaction.',
    body: <>Sessions end and context windows get compacted. The thread doesn't. Weeks later, any agent or person runs <code>coordo trail TASK-7</code> and sees why the approach was chosen.</>,
  },
];

const transcript = [
  ['$ coordo objective set "Let users export their data" --as architect', 'cmd'],
  ['$ coordo say "Stream rows so big accounts stay in memory limits." --on TASK-007 --as architect', 'cmd'],
  ['$ coordo say "Agreed. Batching 1k rows; JSON can follow." --on TASK-007 --as builder', 'cmd'],
  ['', ''],
  ['# a week later, both sessions long since compacted', 'note'],
  ['$ coordo trail TASK-007', 'cmd'],
  ['=== Trail for TASK-007 ===', ''],
  ['🎯 Objective: Let users export their data', ''],
  ['📌 TASK-007  status:done  from:architect  to:builder', ''],
  ['💬 Discussion (2)', ''],
  ['[2026-12-06 10:02Z] architect on TASK-007: Stream rows so big accounts…', ''],
  ['[2026-12-06 10:05Z] builder on TASK-007: Agreed. Batching 1k rows; JSON…', ''],
  ['⚖️  Related decisions (1)', ''],
  ['  DEC-003 [resolved] Should TASK-007 include JSON too?', ''],
  ['🔀 Commits (1)', ''],
  ['  8b2d710 2026-12-06 TASK-007: add CSV export', ''],
];

const rolesConfig = `// .coordo/lead.json: two roles, one tool
{
  "agents": {
    "architect": { "adapter": "claude", "role": "plans and reviews" },
    "builder":   { "adapter": "claude", "role": "implements tasks" }
  }
}`;

export function OneApp() {
  return (
    <section id="one-app" className="features one-app" aria-labelledby="one-app-title">
      <div className="section-intro">
        <div>
          <span className="kicker">MANY AGENTS. ONE APP.</span>
          <h2 id="one-app-title">Even inside one tool,<br />agents need a shared table.</h2>
        </div>
        <p>Two Claude agents, or architect, builder<br />and reviewer roles in Codex. New in v0.5.</p>
      </div>
      <div className="bento">
        {points.map(({ Icon, label, title, body }) => (
          <div className="glass tile oneapp-card" key={label}>
            <div className="tile-top"><span className="icon-box"><Icon size={19} /></span><span className="feature-index">{label}</span></div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        ))}
        <div className="glass tile oneapp-demo">
          <div className="oneapp-demo-grid">
            <div className="oneapp-terminal">
              <div className="formats-file"><span className="small-dot" /> two agents, one ledger</div>
              <pre tabIndex={0} aria-label="Example: setting an objective, discussing a task, and reading its trail">
                {transcript.map(([text, kind], i) => <span key={i} className={`line ${kind}`}>{text || ' '}</span>)}
              </pre>
            </div>
            <div className="oneapp-setup">
              <h3>Set it up in a minute.</h3>
              <p>Name the roles once; each runs through the same tool. Every agent reads the objective and the thread at the start of a session, because <code>coordo init</code> tells it to in <code>CLAUDE.md</code> and <code>AGENTS.md</code>.</p>
              <pre tabIndex={0} aria-label="lead.json with two roles">{rolesConfig}</pre>
              <p className="oneapp-note">Custom role names work with the Markdown and Git ledgers.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
