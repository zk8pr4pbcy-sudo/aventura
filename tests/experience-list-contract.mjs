import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const html=readFileSync('index.html','utf8');
const list=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map(m=>JSON.parse(m[1])).find(data=>data['@type']==='ItemList');
const links=[...html.matchAll(/href="(experience-[^"]+)" data-i18n="home.enterExperience"/g)].map(m=>m[1]);
assert.equal(new Set(links).size,5);
assert.ok(links.every(path=>existsSync(path)));
assert.deepEqual(list.itemListElement,links.map((path,i)=>({
  '@type':'ListItem',position:i+1,url:new URL(path,'https://aventuraksa.com/').href
})));
console.log('Experience list matches the five homepage destinations in order.');
