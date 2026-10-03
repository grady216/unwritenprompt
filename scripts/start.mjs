import {existsSync,cpSync,mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
const target='.next/standalone';
if(!existsSync(`${target}/server.js`))throw new Error('Standalone build missing. Run pnpm build first.');
if(existsSync('public'))cpSync('public',`${target}/public`,{recursive:true});
if(existsSync('.next/static')){mkdirSync(`${target}/.next`,{recursive:true});cpSync('.next/static',`${target}/.next/static`,{recursive:true});}
const child=spawn(process.execPath,[`${target}/server.js`],{stdio:'inherit',env:{...process.env,HOSTNAME:process.env.APP_HOST||'0.0.0.0',PORT:process.env.PORT||'3000'}});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??1));
