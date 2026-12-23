import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Parkfolio — Domain portfolio manager', description: 'Manage, publish, and grow your domain portfolio from one workspace.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
