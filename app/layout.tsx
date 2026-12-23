import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Parkfolio — Domain portfolio manager', description: 'Self-hosted domain portfolio manager: for-sale landing pages, analytics and buyer inquiries.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
