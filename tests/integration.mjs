// Uses a disposable database and a deterministic AI fixture, never a paid API call.
import assert from 'node:assert/strict';
import mysql from 'mysql2/promise';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {createServer} from 'node:net';
if(!process.env.MYSQL_TEST_HOST||!process.env.MYSQL_TEST_USER)throw Error('Set MYSQL_TEST_HOST and MYSQL_TEST_USER for a local test MySQL server.');
const dbName='unwriten_test_'+randomUUID().replaceAll('-','');
const config={host:process.env.MYSQL_TEST_HOST,port:Number(process.env.MYSQL_TEST_PORT||3306),user:process.env.MYSQL_TEST_USER,password:process.env.MYSQL_TEST_PASSWORD||''};
const db=await mysql.createConnection(config);let child;
try{
 await db.query(`CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4`);await db.query(`USE \`${dbName}\``);
 for(const sql of (await readFile('db/schema.sql','utf8')).split(';').map(s=>s.replace(/^--.*$/gm,'').trim()).filter(Boolean))await db.query(sql);
 const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r));const base=`http://127.0.0.1:${port}`,setupToken=randomUUID()+randomUUID();
 child=spawn(process.execPath,['scripts/start.mjs'],{env:{...process.env,PORT:String(port),APP_HOST:'127.0.0.1',APP_URL:base,DB_HOST:config.host,DB_PORT:String(config.port),DB_USER:config.user,DB_PASSWORD:config.password,DB_NAME:dbName,DB_SSL:'false',ADMIN_SETUP_TOKEN:setupToken,GEMINI_API_KEY:'test-fixture-not-a-real-key',NODE_OPTIONS:`--import ${resolve('tests/fake-provider.mjs')}`},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 for(let i=0;i<100;i++){try{if((await fetch(base)).ok)break}catch{}if(child.exitCode!==null)throw Error('Test server exited: '+logs);if(i===99)throw Error('Test server did not start: '+logs);await new Promise(r=>setTimeout(r,100))}
 async function request(path,{body,cookie,origin=base}={}){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',origin}:{}),...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});const type=response.headers.get('content-type')||'';const data=type.includes('application/json')?await response.json():await response.text();return {status:response.status,data,cookie:response.headers.get('set-cookie')?.split(';')[0],headers:response.headers};}
 const password='integration passphrase 123';const auth=(action,email,extra={})=>({action,email,password,...extra});
 const home=await request('/');assert.equal(home.status,200);assert.match(home.data,/UnwritenPrompt/);const asset=home.data.match(/href="([^"]+\.css[^\"]*)"/)[1];assert.equal((await request(asset)).status,200);assert.equal((await request('/signin')).status,200);assert.equal((await request('/setup')).status,200);assert.equal((await request('/does-not-exist')).status,404);assert.equal((await request('/api/studio')).status,401);
 assert.equal((await request('/api/auth',{body:auth('register','user@example.com'),origin:'https://evil.test'})).status,403);
 const user=await request('/api/auth',{body:auth('register','user@example.com')});assert.equal(user.status,200);assert.match(user.headers.get('set-cookie'),/HttpOnly/i);assert.match(user.headers.get('set-cookie'),/Secure/i);assert.match(user.headers.get('set-cookie'),/SameSite=lax/i);
 const other=await request('/api/auth',{body:auth('register','other@example.com')});assert.equal(other.status,200);
 assert.equal((await request('/api/auth',{cookie:user.cookie,body:{action:'profile',email:'changed@example.com',username:'tester'}})).status,403);
 assert.equal(home.headers.get('x-content-type-options'),'nosniff');
 assert.equal(home.headers.get('x-frame-options'),'DENY');
 assert.match(home.headers.get('content-security-policy')||'',/object-src 'none'/);
 assert.equal(home.headers.get('content-security-policy-report-only'),null);
 assert.equal((await request('/api/auth',{body:{...auth('login','user@example.com'),password:'incorrect password 123'}})).status,401);
 const admin=await request('/api/auth',{body:auth('bootstrap','admin@example.com',{setupToken})});assert.equal(admin.status,200);assert.equal((await request('/api/auth',{body:auth('bootstrap','owner2@example.com',{setupToken})})).status,409);
 let data=(await request('/api/studio',{cookie:user.cookie})).data;const userId=data.user.id;assert.equal(data.user.role,'user');assert.equal('password_hash' in data.user,false);assert.equal('users' in data,false);
 const saved=await request('/api/studio',{cookie:user.cookie,body:{action:'save',title:'Private prompt',content:'A studio product image',category:'Product'}});assert.equal(saved.status,200);const promptId=saved.data.id;
 assert.equal((await request('/api/studio',{cookie:other.cookie,body:{action:'edit',id:promptId,title:'Hijack',content:'No'}})).status,404);
 assert.equal((await request('/api/studio',{cookie:other.cookie,body:{action:'delete',id:promptId}})).status,404);
 assert.equal((await request('/api/studio',{cookie:other.cookie,body:{action:'publish',id:promptId,value:true}})).status,404);
  assert.equal((await request('/api/studio',{cookie:user.cookie,body:{action:'publish',id:promptId,value:true}})).status,200);
  assert.equal((await request('/api/studio',{cookie:user.cookie,body:{action:'publish',id:promptId,value:false}})).status,200);
 assert.equal((await request('/api/studio?type=gallery',{cookie:other.cookie})).data.prompts.length,0);
 assert.equal((await request('/api/studio',{cookie:user.cookie,body:{action:'edit',id:promptId,title:'Edited title',content:'Updated content',category:'Product'}})).status,200);
 assert.equal((await request('/api/studio',{cookie:admin.cookie,body:{action:'publish',id:promptId,value:true}})).status,200);
 assert.equal((await request('/api/studio',{cookie:admin.cookie,body:{action:'feature',id:promptId,value:true}})).status,200);
 assert.equal((await request('/api/studio?type=gallery',{cookie:other.cookie})).data.prompts[0].featured,1);
 assert.equal((await request('/api/studio',{cookie:admin.cookie,body:{action:'user',id:userId,quota:1,banned:false}})).status,200);
 const generation={action:'generate',frames:['data:image/webp;base64,UklGRgQAAABXRUJQ'],title:'Test frame',notes:''};
 assert.equal((await request('/api/studio',{cookie:user.cookie,body:{...generation,frames:['invalid']}})).status,400);
 const simultaneous=await Promise.all([request('/api/studio',{cookie:user.cookie,body:generation}),request('/api/studio',{cookie:user.cookie,body:generation})]);assert.deepEqual(simultaneous.map(r=>r.status).sort(),[200,429]);
 data=(await request('/api/studio',{cookie:user.cookie})).data;assert.equal(data.used,1);const generated=data.prompts.find(p=>p.category==='Generated');assert.ok(generated?.media);
 const media=await request('/api/studio?type=media&id='+generated.media,{cookie:user.cookie});assert.equal(media.status,200);assert.equal(media.headers.get('content-type'),'image/webp');assert.equal((await request('/api/studio?type=media&id='+generated.media,{cookie:other.cookie})).status,404);
 await request('/api/studio',{cookie:admin.cookie,body:{action:'publish',id:generated.id,value:true}});assert.equal((await request('/api/studio?type=media&id='+generated.media,{cookie:other.cookie})).status,200);
 await request('/api/studio',{cookie:admin.cookie,body:{action:'user',id:userId,quota:3,banned:false}});
 assert.equal((await request('/api/studio',{cookie:user.cookie,body:{...generation,notes:'TEST_PROVIDER_FAILURE'}})).status,502);
 const [[failed]]=await db.query("SELECT COUNT(*) AS n FROM activity WHERE owner=? AND action='generate' AND status='failed'",[userId]);assert.equal(failed.n,1);
 await request('/api/studio',{cookie:admin.cookie,body:{action:'user',id:userId,quota:3,banned:true}});assert.equal((await request('/api/studio',{cookie:user.cookie})).status,401);assert.equal((await request('/api/auth',{body:auth('login','user@example.com')})).status,403);
 await request('/api/studio',{cookie:admin.cookie,body:{action:'user',id:userId,quota:3,banned:false}});const login=await request('/api/auth',{body:auth('login','user@example.com')});assert.equal(login.status,200);
 assert.equal((await request('/api/studio',{cookie:login.cookie,body:{action:'delete',id:generated.id}})).status,200);assert.equal((await request('/api/studio?type=media&id='+generated.media,{cookie:login.cookie})).status,200);assert.equal((await request('/api/studio?type=gallery',{cookie:other.cookie})).data.prompts.some(p=>p.id===generated.id),true);assert.equal((await request('/api/studio',{cookie:admin.cookie,body:{action:'delete',id:generated.id}})).status,200);assert.equal((await request('/api/studio?type=media&id='+generated.media,{cookie:login.cookie})).status,404);
 assert.equal((await request('/api/auth',{cookie:login.cookie,body:{action:'logout'}})).status,200);assert.equal((await request('/api/studio',{cookie:login.cookie})).status,401);
 const [sessions]=await db.query('SELECT token_hash FROM sessions');assert.ok(sessions.every(s=>/^[a-f0-9]{64}$/.test(s.token_hash)));
 for(let i=0;i<11;i++)data=await request('/api/auth',{body:auth('login','nonexistent@example.com')});assert.equal(data.status,429);
 console.log('PASS: production pages/assets, login/logout, CSRF, one-time admin setup, private CRUD/media, publication, quota concurrency, provider failure, session revocation and rate limits.');
}finally{
 if(child){child.kill('SIGTERM');await new Promise(r=>{if(child.exitCode!==null)r();else child.once('exit',r)})}
 await db.query(`DROP DATABASE IF EXISTS \`${dbName}\``);await db.end();
}
