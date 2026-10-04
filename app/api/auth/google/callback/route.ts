import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {randomUUID} from 'node:crypto';
import {rows,run} from '../../../../../lib/database';
import {createSession,sessionCookie,cookieOptions} from '../../../../../lib/auth';
import {digest,hashPassword,secretMatches,token} from '../../../../../lib/security';

export const runtime='nodejs';

function fail(request:Request,code:string){return NextResponse.redirect(new URL('/signin?error='+encodeURIComponent(code),request.url));}

export async function GET(request:Request){
  const clientId=process.env.GOOGLE_CLIENT_ID,clientSecret=process.env.GOOGLE_CLIENT_SECRET,appUrl=process.env.APP_URL;
  if(!clientId||!clientSecret||!appUrl)return fail(request,'google_setup');
  const url=new URL(request.url),code=url.searchParams.get('code'),state=url.searchParams.get('state');
  const jar=await cookies(),expectedState=jar.get('google_oauth_state')?.value,expectedNonce=jar.get('google_oauth_nonce')?.value;
  jar.delete('google_oauth_state');jar.delete('google_oauth_nonce');
  if(!code||!state||!expectedState||!expectedNonce||!secretMatches(state,expectedState))return fail(request,'google_state');
  const redirectUri=new URL('/api/auth/google/callback',appUrl).toString();
  const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,grant_type:'authorization_code'}),cache:'no-store'});
  if(!tokenResponse.ok)return fail(request,'google_exchange');
  const oauth:any=await tokenResponse.json();
  if(typeof oauth.id_token!=='string'||typeof oauth.access_token!=='string')return fail(request,'google_token');
  const parts=oauth.id_token.split('.');
  if(parts.length!==3)return fail(request,'google_token');
  let claims:any;try{claims=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));}catch{return fail(request,'google_token')}
  if(claims.iss!=='https://accounts.google.com'&&claims.iss!=='accounts.google.com')return fail(request,'google_token');
  if(claims.aud!==clientId||claims.nonce!==expectedNonce||typeof claims.exp!=='number'||claims.exp*1000<Date.now())return fail(request,'google_token');
  const infoResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:`Bearer ${oauth.access_token}`},cache:'no-store'});
  if(!infoResponse.ok)return fail(request,'google_profile');
  const profile:any=await infoResponse.json();
  const email=typeof profile.email==='string'?profile.email.trim().toLowerCase():'';
  if(!profile.email_verified||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return fail(request,'google_email');
  let [user]=await rows<{id:string;banned:number}>('SELECT id,banned FROM users WHERE email=?',[email]);
  if(user?.banned)return fail(request,'suspended');
  let id=user?.id;
  if(!id){
    id=randomUUID();
    const placeholder=await hashPassword(token()+token());
    try{await run('INSERT INTO users(id,email,password_hash) VALUES(?,?,?)',[id,email,placeholder]);}
    catch(e){if((e as any).code==='ER_DUP_ENTRY'){[user]=await rows<{id:string;banned:number}>('SELECT id,banned FROM users WHERE email=?',[email]);if(!user||user.banned)return fail(request,'suspended');id=user.id;}else throw e;}
  }
  const session=await createSession(id);
  const response=NextResponse.redirect(new URL('/',appUrl));
  response.cookies.set(sessionCookie,session,cookieOptions());
  return response;
}
