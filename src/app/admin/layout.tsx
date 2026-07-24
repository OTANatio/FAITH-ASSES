import type { ReactNode } from 'react';

export const metadata = {
  title: 'FaithAssess Admin',
  description: 'Admin dashboard for course management, question banks, exams, and analytics.',
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-text">
      {children}
    </div>
  );
}
