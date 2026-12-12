import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('..',import.meta.url));
const guides=JSON.parse(readFileSync(path.join(root,'content/guides.json'),'utf8'));
const sitemap=readFileSync(path.join(root,'dist/sitemap.xml'),'utf8');
const titles=new Set();
for(const route of ['',...guides.map(g=>`guides/${g.slug}/`)]){
 const html=readFileSync(path.join(root,'dist',route,'index.html'),'utf8');
 const title=html.match(/<title>(.*?)<\/title>/)?.[1];
 assert(title&&!titles.has(title),'Missing or duplicate title');titles.add(title);
 assert(html.includes(`rel="canonical" href="https://coordo-cli.vercel.app/${route}"`),'Wrong canonical');
 assert(sitemap.includes(`<loc>https://coordo-cli.vercel.app/${route}</loc>`),'Missing sitemap URL');
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1,'Expected exactly one initial HTML H1');
 for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(match[1]);
 if(route){
   assert(!html.includes('/src/main.jsx'),'Guide loads development application');
   const css=html.match(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/)[1];
   assert(existsSync(path.resolve(root,'dist',route,css)),'Guide CSS path is broken');
 }
}
assert.equal((sitemap.match(/<loc>/g)||[]).length,guides.length+1,'Sitemap includes unexpected URLs');
console.log('SEO checks passed: unique titles, canonical HTML, sitemap, H1, schema JSON and guide CSS.');
