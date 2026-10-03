import Studio from './studio';
import {currentUser} from '../lib/auth';
export const dynamic='force-dynamic';
export default async function Page(){let signedIn=false;try{signedIn=!!(await currentUser());}catch{}return <Studio signedIn={signedIn}/>;}
