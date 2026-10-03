import mysql,{type Pool,type PoolConnection,type RowDataPacket,type ResultSetHeader} from 'mysql2/promise';
const globalDb=globalThis as unknown as {unwritenPool?:Pool};
export function getPool():Pool{
 if(!process.env.DB_HOST||!process.env.DB_USER||!process.env.DB_NAME)throw new Error('Database setup required. Configure DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME.');
 if(!globalDb.unwritenPool){globalDb.unwritenPool=mysql.createPool({host:process.env.DB_HOST,user:process.env.DB_USER,password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME,port:Number(process.env.DB_PORT||3306),connectionLimit:5,waitForConnections:true,queueLimit:25,connectTimeout:10000,timezone:'Z',charset:'utf8mb4',...(process.env.DB_SSL==='true'?{ssl:{rejectUnauthorized:true}}:{})});globalDb.unwritenPool.on('connection',connection=>connection.query("SET time_zone = '+00:00'"));}
 return globalDb.unwritenPool;
}
export type Executor=Pool|PoolConnection;
export async function rows<T=Record<string,unknown>>(sql:string,values:(string|number|boolean|Buffer|Date|null)[]=[],db:Executor=getPool()):Promise<T[]>{const [r]=await db.execute<RowDataPacket[]>(sql,values);return r as T[];}
export async function run(sql:string,values:(string|number|boolean|Buffer|Date|null)[]=[],db:Executor=getPool()){const [r]=await db.execute<ResultSetHeader>(sql,values);return r;}
export async function transaction<T>(fn:(db:PoolConnection)=>Promise<T>):Promise<T>{const db=await getPool().getConnection();try{await db.beginTransaction();const r=await fn(db);await db.commit();return r;}catch(e){await db.rollback();throw e;}finally{db.release();}}
DB_HOST=srv2250.hstgr.io
DB_USER=u754055129_unwritenprompt
DB_PASSWORD=Rhghrgygm27!!
DB_NAME=u754055129_unwritenprompt
DB_PORT=3306
APP_URL=https://unwritenprompt.io
ADMIN_SETUP_TOKEN=Rhghrgygm27!!