import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Impact Dashboard',
  description: 'GitHub Engineer Impact Dashboard — measuring what matters in engineering contributions',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-14 items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5 text-foreground hover:opacity-80 transition-opacity">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </div>
                <span className="text-sm font-semibold tracking-tight">Impact Dashboard</span>
              </Link>
              <div className="flex items-center gap-1">
                <Link
                  href="/"
                  className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-foreground hover:bg-card transition-colors"
                >
                  Rankings
                </Link>
                <Link
                  href="/explore"
                  className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-foreground hover:bg-card transition-colors"
                >
                  Explore
                </Link>
                <Link
                  href="/compare"
                  className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-foreground hover:bg-card transition-colors"
                >
                  Compare
                </Link>
                <Link
                  href="/methodology"
                  className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-foreground hover:bg-card transition-colors"
                >
                  Methodology
                </Link>
              </div>
            </div>
          </div>
        </nav>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
