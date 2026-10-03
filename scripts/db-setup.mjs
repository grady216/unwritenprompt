import {readFile} from 'node:fs/promises';
import mysql from 'mysql2/promise';
import {loadEnvFile} from 'node:process';
try{loadEnvFile('.env')}catch{}
for(const key of ['DB_HOST','DB_USER','DB_NAME'])if(!process.env[key])throw new Error(`Missing ${key}`);
const db=await mysql.createConnection({host:process.env.DB_HOST,user:process.env.DB_USER,password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME,port:Number(process.env.DB_PORT||3306),...(process.env.DB_SSL==='true'?{ssl:{rejectUnauthorized:true}}:{})});
try{const source=await readFile(new URL('../db/schema.sql',import.meta.url),'utf8');for(const sql of source.split(';').map(s=>s.replace(/^--.*$/gm,'').trim()).filter(Boolean))await db.query(sql);console.log('Database tables ready.');}finally{await db.end()}
