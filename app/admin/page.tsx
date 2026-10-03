import {redirect} from 'next/navigation';
import Studio from '../studio';
import {currentUser} from '../../lib/auth';

export const dynamic='force-dynamic';

export default async function AdminPage(){
  let user=null;
  try{user=await currentUser();}catch{}
  if(!user)redirect('/signin');
  if(user.role!=='admin')redirect('/');
  return <Studio signedIn initialView="admin"/>;
}
