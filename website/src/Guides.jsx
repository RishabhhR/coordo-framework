import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import guides from '../content/guides.json';
export default function Guides() {
  return <section className="lead-explainer" id="guides" aria-labelledby="guides-heading"><div className="section-intro"><div><span className="kicker">A PRACTICAL START</span><h2 id="guides-heading">Build your agent workflow.</h2></div></div><div className="lead-stages">{guides.map(g=><article className="glass lead-stage" key={g.slug}><h3><a href={`./guides/${g.slug}/`}>{g.title} <ArrowUpRight size={16}/></a></h3><p>{g.description}</p></article>)}</div></section>;
}
