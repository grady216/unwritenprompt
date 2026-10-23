import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {randomUUID,createPublicKey,verify as verifySignature} from 'node:crypto';
import {rows,run} from '../../../../../lib/database';
import {createSession,sessionCookie,cookieOptions} from '../../../../../lib/auth';
import {hashPassword,secretMatches,token} from '../../../../../lib/security';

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
  try {
  const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,grant_type:'authorization_code'}),signal:AbortSignal.timeout(10000),cache:'no-store'});
  if(!tokenResponse.ok)return fail(request,'google_exchange');
  const oauth:any=await tokenResponse.json();
  if(typeof oauth.id_token!=='string'||typeof oauth.access_token!=='string')return fail(request,'google_token');
  // Verify the Google-signed ID token before trusting any claims.
  const parts=oauth.id_token.split('.');
  if(parts.length!==3)return fail(request,'google_token');
  let header:any,claims:any;
  try{
    header=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
    claims=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));
  }catch{return fail(request,'google_token')}
  if(header.alg!=='RS256'||typeof header.kid!=='string')return fail(request,'google_token');
  let verified=false;
  try{
    const keysResponse=await fetch('https://www.googleapis.com/oauth2/v3/certs',{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!keysResponse.ok)return fail(request,'google_token');
    const jwks:any=await keysResponse.json();
    const key=Array.isArray(jwks.keys)?jwks.keys.find((k:any)=>k.kid===header.kid&&k.kty==='RSA'&&k.use==='sig'&&k.alg==='RS256'):null;
    if(!key)return fail(request,'google_token');
    verified=verifySignature('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),createPublicKey({key,format:'jwk'}),Buffer.from(parts[2],'base64url'));
  }catch{return fail(request,'google_token')}
  if(!verified)return fail(request,'google_token');
  if(claims.iss!=='https://accounts.google.com'&&claims.iss!=='accounts.google.com')return fail(request,'google_token');
  if(claims.aud!==clientId||claims.nonce!==expectedNonce||typeof claims.sub!=='string'||!claims.sub||typeof claims.exp!=='number'||claims.exp*1000<=Date.now()||typeof claims.iat!=='number'||claims.iat*1000>Date.now()+60000||claims.iat*1000<Date.now()-86400000)return fail(request,'google_token');
  const infoResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:`Bearer ${oauth.access_token}`},signal:AbortSignal.timeout(10000),cache:'no-store'});
  if(!infoResponse.ok)return fail(request,'google_profile');
  const profile:any=await infoResponse.json();
  if(profile.sub!==claims.sub)return fail(request,'google_profile');
  const email=typeof profile.email==='string'?profile.email.trim().toLowerCase():'';
  if(!profile.email_verified||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return fail(request,'google_email');
  // Google identity is keyed by its immutable subject, not by a potentially reassigned email.
  let [user]=await rows<{id:string;banned:number}>('SELECT id,banned FROM users WHERE google_sub=?',[claims.sub]);
  if(user?.banned)return fail(request,'suspended');
  let id=user?.id;
  if(!id){
    const [existing]=await rows<{id:string}>('SELECT id FROM users WHERE email=?',[email]);
    // Never silently merge a Google login into a password-based account.
    if(existing)return fail(request,'google_link_required');
    id=randomUUID();
    const placeholder=await hashPassword(token()+token());
    try{await run('INSERT INTO users(id,email,password_hash,google_sub) VALUES(?,?,?,?)',[id,email,placeholder,claims.sub]);}
    catch(e){if((e as any).code==='ER_DUP_ENTRY')return fail(request,'google_link_required');throw e;}
  }
  const session=await createSession(id);
  const response=NextResponse.redirect(new URL('/',appUrl));
  response.cookies.set(sessionCookie,session,cookieOptions());
  return response;
  } catch (error) {
    console.error('Google OAuth callback failed:', error instanceof Error ? {name:error.name,code:(error as any).code} : {});
    return fail(request,'google_unavailable');
  }
}
