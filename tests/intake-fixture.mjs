import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../scripts/intake/worker.mjs';

export function fixture() {
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync('scripts/intake/schema.sql','utf8'));
  const messages=[], tasks=[];
  const env={
    ORIGIN:'https://pilot.test',INBOX:'inbox@example.invalid',FROM:'site@example.invalid',
    LIMIT:{limit:async()=>({success:true})},
    EMAIL:{send:async msg=>messages.push(msg)},
    DB:{prepare:sql=>({bind:(...args)=>({
      run:()=>({meta:db.prepare(sql).run(...args)}),
      first:()=>db.prepare(sql).get(...args),
      all:()=>({results:db.prepare(sql).all(...args)})
    })})}
  };
  const post=(data,origin=env.ORIGIN)=>worker.fetch(new Request(env.ORIGIN+'/api/requests',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)
  }),env,{waitUntil:p=>tasks.push(p)});
  return {db,env,post,messages,flush:()=>Promise.all(tasks),cron:()=>worker.scheduled({},env)};
}
