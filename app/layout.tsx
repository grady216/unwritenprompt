import type {Metadata} from "next";import "./globals.css";
export const metadata:Metadata={title:"UnwritenPrompt — Visual prompt studio",description:"Turn visual references into structured creative prompts. Save, export and explore a curated gallery.",icons:{icon:"/unwritenprompt-logo.png.png"}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
