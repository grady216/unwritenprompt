import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {token} from '../../../../lib/security';

export const runtime='nodejs';

export async function GET(request:Request){
  const clientId=process.env.GOOGLE_CLIENT_ID;
  const appUrl=process.env.APP_URL;
  if(!clientId||!appUrl)return NextResponse.redirect(new URL('/signin?error=google_setup',request.url));
  const state=token();
  const nonce=token();
  const jar=await cookies();
  const secure=process.env.NODE_ENV==='production';
  jar.set('google_oauth_state',state,{httpOnly:true,secure,sameSite:'lax',path:'/',maxAge:600});
  jar.set('google_oauth_nonce',nonce,{httpOnly:true,secure,sameSite:'lax',path:'/',maxAge:600});
  const redirectUri=new URL('/api/auth/google/callback',appUrl).toString();
  const url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id',clientId);
  url.searchParams.set('redirect_uri',redirectUri);
  url.searchParams.set('response_type','code');
  url.searchParams.set('scope','openid email profile');
  url.searchParams.set('state',state);
  url.searchParams.set('nonce',nonce);
  url.searchParams.set('prompt','select_account');
  return NextResponse.redirect(url);
}
