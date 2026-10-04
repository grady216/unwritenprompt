import {cookies} from 'next/headers';
import {rows,run,transaction} from './database';
import {digest,token,HttpError} from './security';
export type User={id:string;email:string;username:string|null;role:'user'|'admin';quota:number;banned:number};
export const sessionCookie='unwriten_session';
export async function currentUser():Promise<User|null>{const value=(await cookies()).get(sessionCookie)?.value;if(!value||!/^[A-Za-z0-9_-]{43}$/.test(value))return null;const [u]=await rows<User>('SELECT u.id,u.email,u.username,u.role,u.quota,u.banned FROM sessions s JOIN users u ON u.id=s.owner WHERE s.token_hash=? AND s.expires>UTC_TIMESTAMP()',[digest(value)]);return u||null;}
export async function requireUser(){const u=await currentUser();if(!u)throw new HttpError('Sign in to continue.',401);if(u.banned)throw new HttpError('This account has been suspended.',403);return u;}
export async function createSession(owner:string){const value=token();await run('INSERT INTO sessions(token_hash,owner,expires) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 7 DAY))',[digest(value),owner]);await run('DELETE FROM sessions WHERE expires<UTC_TIMESTAMP()');return value;}
export function cookieOptions(){return {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:7*86400};}
export async function rateLimit(key:string,limit=10){await transaction(async db=>{await run('INSERT IGNORE INTO rate_limits(bucket,count,window_start) VALUES(?,0,UTC_TIMESTAMP())',[key],db);const [v]=await rows<{count:number;elapsed:number}>('SELECT count,TIMESTAMPDIFF(SECOND,window_start,UTC_TIMESTAMP()) AS elapsed FROM rate_limits WHERE bucket=? FOR UPDATE',[key],db);if(v.elapsed>=900)await run('UPDATE rate_limits SET count=1,window_start=UTC_TIMESTAMP() WHERE bucket=?',[key],db);else{if(v.count>=limit)throw new HttpError('Too many attempts. Try again in 15 minutes.',429);await run('UPDATE rate_limits SET count=count+1 WHERE bucket=?',[key],db);}});}
