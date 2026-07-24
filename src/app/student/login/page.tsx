'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api-client';

export default function StudentLoginPage() {
  const [studentId, setStudentId] = useState('student@faith.org');
  const [password, setPassword] = useState('student123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const res = await apiClient.login(studentId, password);
    if (res.success && res.user && res.user.role === 'student') {
      window.location.href = '/student';
    } else {
      setError(res.error || 'Invalid Student ID/Email or Access Password.');
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-text flex items-center justify-center px-6 py-12 font-sans">
      <div className="w-full max-w-md rounded-[2rem] border border-border bg-surface p-8 sm:p-10 shadow-lg space-y-8">
        <div className="text-center space-y-2">
          <span className="inline-flex rounded-full bg-secondary/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
            Student Portal
          </span>
          <h1 className="text-heading-2 font-heading text-text-primary">
            Student Examination Login
          </h1>
          <p className="text-body-sm text-text-secondary">
            Enter your student credentials to access your assigned CBT exams and courses.
          </p>
        </div>

        {/* Demo Credentials Alert Box */}
        <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-4 text-xs space-y-1 text-text-primary">
          <p className="font-bold text-secondary uppercase tracking-wider">🔑 Demo Credentials</p>
          <p><strong>Student ID / Email:</strong> <code className="font-mono font-bold text-secondary">student@faith.org</code></p>
          <p><strong>Access Password:</strong> <code className="font-mono font-bold text-secondary">student123</code></p>
        </div>

        {error && (
          <div className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-xs font-semibold text-danger">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <label className="block space-y-2 text-sm font-medium text-text-primary">
            <span>Student ID / Email</span>
            <input
              required
              type="text"
              placeholder="e.g. student@faith.org or STD-8840"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            />
          </label>

          <label className="block space-y-2 text-sm font-medium text-text-primary">
            <span>Access Password</span>
            <input
              required
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20"
            />
          </label>

          <button
            disabled={isLoading}
            type="submit"
            className="w-full rounded-2xl bg-secondary px-6 py-3.5 text-sm font-semibold text-secondary-foreground transition hover:bg-secondary-muted disabled:opacity-50 shadow-xs"
          >
            {isLoading ? 'Authenticating via API...' : 'Login to Student Portal →'}
          </button>
        </form>

        <div className="pt-4 border-t border-border text-center text-xs text-text-muted">
          <Link href="/" className="hover:text-text-primary hover:underline">
            ← Return to Home Page
          </Link>
        </div>
      </div>
    </main>
  );
}
