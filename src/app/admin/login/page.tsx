'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api-client';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('admin@faith.org');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const res = await apiClient.login(email, password);
    if (res.success && res.user && res.user.role === 'admin') {
      window.location.href = '/admin';
    } else {
      setError(res.error || 'Invalid Admin credentials.');
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-text flex items-center justify-center px-6 py-12 font-sans">
      <div className="w-full max-w-md rounded-[2rem] border border-border bg-surface p-8 sm:p-10 shadow-lg space-y-8">
        <div className="text-center space-y-2">
          <span className="inline-flex rounded-full bg-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Security Control
          </span>
          <h1 className="text-heading-2 font-heading text-text-primary">
            Admin Dashboard Login
          </h1>
          <p className="text-body-sm text-text-secondary">
            Restricted access portal for course administration, question bank setup, and CBT result auditing.
          </p>
        </div>

        {/* Demo Credentials Alert Box */}
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 text-xs space-y-1 text-text-primary">
          <p className="font-bold text-primary uppercase tracking-wider">🔑 Admin Credentials</p>
          <p><strong>Admin Email:</strong> <code className="font-mono font-bold text-primary">admin@faith.org</code></p>
          <p><strong>Password:</strong> <code className="font-mono font-bold text-primary">admin123</code></p>
        </div>

        {error && (
          <div className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-xs font-semibold text-danger">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <label className="block space-y-2 text-sm font-medium text-text-primary">
            <span>Admin Email</span>
            <input
              required
              type="email"
              placeholder="e.g. admin@faith.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="block space-y-2 text-sm font-medium text-text-primary">
            <span>Security Password</span>
            <input
              required
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <button
            disabled={isLoading}
            type="submit"
            className="w-full rounded-2xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-muted disabled:opacity-50 shadow-xs"
          >
            {isLoading ? 'Authenticating via API...' : 'Login to Admin Dashboard →'}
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
