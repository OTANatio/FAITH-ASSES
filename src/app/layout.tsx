import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FaithAssess CBT',
  description: 'Church-based computer-based testing platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen bg-background text-text font-sans antialiased">{children}</body>
    </html>
  );
}
