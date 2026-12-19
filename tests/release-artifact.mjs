// Check the final build, not the unprocessed templates.
import {readFileSync as read, readdirSync as list, statSync} from 'node:fs';
import assert from 'node:assert/strict';
const html = file => read('_site/'+file,'utf8');
const files=list('_site').filter(f=>f.endsWith('.html'));
let facts=0, trails=0;
for (const file of files) {
  const page=html(file);
  const csp=page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1];
  assert.ok(csp?.includes("object-src 'none'"),file);
  assert.ok(!csp.match(/script-src [^;]*'unsafe-(inline|eval)'/),file);
  for(const link of page.match(/<a\s[^>]+target="_blank"[^>]*>/gi)||[]) assert.match(link,/noopener|noreferrer/);
  if (!file.startsWith('experience-')) continue;
  const data=[...page.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const crumbs=data.filter(d=>d['@type']==='BreadcrumbList');
  assert.equal(crumbs.length,1,file);
  assert.equal(crumbs[0].itemListElement[1].item,'https://aventuraksa.com/'+file);
  assert.match(crumbs[0].itemListElement[1].name,/[\u0600-\u06ff]/);
  trails++;
  facts+=(page.match(/class="format-facts"/g)||[]).length;
}
assert.equal(facts,7);
assert.equal(trails,9);
assert.ok(statSync('_site/assets/fonts/alexandria-variable.woff2').size < 150000);
assert.match(html('index.html'),/as="font" href="assets\/fonts\/alexandria-variable.woff2"/);
console.log(files.length,'root templates checked,',trails,'trails and',facts,'offer summaries');
