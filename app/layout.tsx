import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Sidebar, Header } from '@/components/layout';
import Providers from '@/components/Providers';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  display: 'swap',
  variable: '--font-inter',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['700'],
  display: 'swap',
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Titanium Trading Platform v1.0.8',
  description: 'AI-powered algorithmic trading platform with natural language strategy building',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className={`${inter.className} h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30 overflow-hidden antialiased`}>
        <Providers>
          <div className="flex h-screen bg-slate-950">
            <Sidebar />
            
            {/* Main Content Area */}
            <div className="flex-1 flex flex-col relative h-full">
              <Header />
              
              {/* Scrollable Workspace */}
              <main className="flex-1 overflow-y-auto bg-gradient-to-br from-slate-950 via-slate-950 to-blue-900/10 custom-scrollbar">
              <div className="px-7 sm:px-8 lg:px-14 pt-10 pb-32 max-w-[1600px] mx-auto w-full space-y-10">
                  {children}
                </div>
              </main>

              {/* Decorative elements */}
              <div className="fixed bottom-0 right-0 w-[50vw] h-[50vh] bg-blue-600/5 blur-[120px] pointer-events-none rounded-full translate-x-1/2 translate-y-1/2 z-0"></div>
              <div className="fixed top-20 left-72 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent z-10"></div>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
