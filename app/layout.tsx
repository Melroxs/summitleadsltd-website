import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./wedding-demo.css";
export const metadata:Metadata={title:{default:"The Event Book | Wedding Memory Collection",template:"%s | The Event Book"},description:"A shared digital wedding album for guest photos, videos, messages, venue slideshows and lasting keepsakes.",metadataBase:new URL("https://event-book-wedding-demo.vercel.app"),applicationName:"The Event Book",alternates:{canonical:"/"},robots:{index:true,follow:true},openGraph:{type:"website",siteName:"The Event Book",title:"The Event Book | A shared wedding memory collection",description:"Bring guest photographs, videos and messages together in one living digital wedding album.",url:"https://event-book-wedding-demo.vercel.app"}};
export const viewport:Viewport={themeColor:"#090d13",colorScheme:"dark"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
