import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const origin = 'https://coordo-cli.vercel.app';
const guides = JSON.parse(readFileSync(path.join(root, 'content/guides.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const links = prefix => guides.map(g => `<li><a href="${prefix}${g.slug}/">${escape(g.title)}</a></li>`).join('');
const template = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
// Reuse the production stylesheet, without loading the homepage application on guide pages.
const stylesheet = template.match(/<link[^>]+rel="stylesheet"[^>]*>/)?.[0]?.replace(/href="\.\//, 'href="../../');
if (!stylesheet) throw new Error('Production stylesheet missing');
const styles = `<style>.guide-shell{max-width:850px;margin:auto;padding:32px 24px 80px}.guide-nav{display:flex;gap:24px;justify-content:space-between;font-size:14px;margin-bottom:64px}.guide-shell h1{font-size:clamp(32px,5vw,52px);letter-spacing:-1.7px;line-height:1.12;font-weight:550;margin:20px 0}.guide-shell h2{font-size:24px;margin:36px 0 14px}.guide-shell p,.guide-shell li{font-size:16px;line-height:1.85;color:var(--secondary)}.guide-shell pre{padding:22px;border-radius:16px;background:var(--muted);overflow:auto;margin:20px 0;white-space:pre;font-size:13px;line-height:1.7}.guide-shell a{color:var(--accent);text-decoration:underline;text-underline-offset:4px}.guide-shell ul{padding-left:22px}.guide-related{padding:28px;border-radius:24px;margin-top:48px}.guide-date{font-size:12px!important}</style>`;
for (const g of guides) {
  const canonical = `${origin}/guides/${g.slug}/`;
  const schema = {'@context':'https://schema.org','@type':'TechArticle',headline:g.title,description:g.description,url:canonical,inLanguage:'en',isPartOf:{'@type':'WebSite',name:'Coordo',url:origin+'/'},about:{'@type':'SoftwareApplication',name:'Coordo',url:origin+'/'}};
  const html = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(g.title)} | Coordo</title><meta name="description" content="${escape(g.description)}"><link rel="canonical" href="${canonical}"><link rel="icon" href="../../favicon.ico"><meta property="og:type" content="article"><meta property="og:site_name" content="Coordo"><meta property="og:title" content="${escape(g.title)}"><meta property="og:description" content="${escape(g.description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${origin}/og-image.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(g.title)}"><meta name="twitter:description" content="${escape(g.description)}"><meta name="twitter:image" content="${origin}/og-image.png">${stylesheet}${styles}<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script></head><body><div class="guide-shell"><nav class="guide-nav" aria-label="Guide navigation"><a href="../../">Coordo home</a><a href="https://github.com/RishabhhR/coordo-framework">GitHub documentation</a></nav><main><article><span class="kicker">COORDO GUIDES</span><h1>${escape(g.title)}</h1><p>${escape(g.intro)}</p>${g.sections.map(s=>`<section><h2>${escape(s.heading)}</h2><p>${escape(s.text)}</p>${s.code?`<pre><code>${escape(s.code)}</code></pre>`:''}${s.note?`<p>${escape(s.note)}</p>`:''}</section>`).join('')}</article><aside class="glass guide-related" aria-label="Related guides"><h2>Keep exploring</h2><ul>${links('../')}</ul><p><a href="../../#how-lead-works">Explore the Coordo workflow</a></p></aside></main></div></body></html>`;
  const dir = path.join(root,'dist/guides',g.slug);mkdirSync(dir,{recursive:true});writeFileSync(path.join(dir,'index.html'),html);
}
// Omit lastmod rather than inventing a modification date on every build.
const urls = [origin+'/',...guides.map(g=>`${origin}/guides/${g.slug}/`)];
writeFileSync(path.join(root,'dist/sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>`<url><loc>${url}</loc></url>`).join('')}</urlset>\n`);
console.log(`Generated ${guides.length} static guides and canonical sitemap.`);
