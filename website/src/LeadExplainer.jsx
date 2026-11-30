import React from 'react';
import { BrainCircuit, Workflow, CheckCheck, ArrowUpRight } from 'lucide-react';

const stages = [
  {
    Icon: BrainCircuit,
    label: '01 / PLAN',
    title: 'Claude turns a goal into tasks.',
    body: <>By default, <code>coordo lead</code> calls the Claude Code CLI to read the project and propose assignments. Set <code>claude.plannerModel</code> to pick the planning model; otherwise the Claude CLI uses its default.</>,
  },
  {
    Icon: Workflow,
    label: '02 / BUILD',
    title: 'Your profiles choose who builds.',
    body: <>Each agent profile selects a tool, role, and optional model. Claude can plan while Codex builds—or architect, builder, and reviewer profiles can all use Claude. The lead runs one task at a time.</>,
  },
  {
    Icon: CheckCheck,
    label: '03 / REVIEW',
    title: 'A reviewer checks the result.',
    body: <>With a verifier configured, the lead creates a review task after another agent closes its work. The reviewer records checks and findings. Defects return to the author for a fix and another review.</>,
  },
];

export default function LeadExplainer() {
  return (
    <section className="lead-explainer" id="how-lead-works" aria-labelledby="lead-heading">
      <div className="section-intro">
        <div>
          <span className="kicker">THE TOOLS BEHIND THE TEAM</span>
          <h2 id="lead-heading">Who does the thinking?</h2>
        </div>
        <p>Your goal. Your tools.<br />A clear path through the work.</p>
      </div>
      <div className="lead-stages">
        {stages.map(({ Icon, label, title, body }) => (
          <article className="glass lead-stage" key={label}>
            <div className="tile-top"><span className="icon-box"><Icon size={19} /></span><span className="feature-index">{label}</span></div>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <div className="glass lead-options">
        <p><strong>Choose a different starting point.</strong> Enable the optional Model Router to select the planner model, or supply <code>--plan-file</code> to use your own task plan without a planning LLM. Run <code>coordo lead</code> without a goal to work through existing assignments.</p>
        <p>Configure profiles and the verifier in <code>.coordo/lead.json</code>. Agent tools need your own access; usage follows their billing. The ledger records completion and review notes—verification still depends on the reviewer performing the checks.</p>
        <a href="https://github.com/RishabhhR/coordo-framework#autonomous-mode-coordo-lead" target="_blank" rel="noreferrer">Explore lead configuration <ArrowUpRight size={13} /></a>
      </div>
    </section>
  );
}
