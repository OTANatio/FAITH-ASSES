'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function StudentDashboard() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [studentName, setStudentName] = useState('Samuel Okafor');
  const [studentEmail, setStudentEmail] = useState('student@faith.org');
  const [studentId, setStudentId] = useState('STD-8840');
  const [activeTab, setActiveTab] = useState<'exams' | 'courses' | 'history'>('exams');

  useEffect(() => {
    const raw = localStorage.getItem('faithassess_session');
    if (raw) {
      try {
        const sess = JSON.parse(raw);
        if (sess && sess.role === 'student') {
          setIsAuthenticated(true);
          if (sess.name) setStudentName(sess.name);
          if (sess.email) setStudentEmail(sess.email);
          if (sess.studentId) setStudentId(sess.studentId);
          return;
        }
      } catch (e) {
        // Fallthrough
      }
    }
    setIsAuthenticated(false);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('faithassess_session');
    window.location.href = '/student/login';
  };

  if (isAuthenticated === null) {
    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <p className="text-body-md text-text-secondary animate-pulse">Loading Student Portal...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md rounded-[2rem] border border-border bg-surface p-8 text-center shadow-lg space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary/10 text-3xl">
            🎓
          </div>
          <div className="space-y-2">
            <h2 className="text-heading-3 font-heading text-text-primary">Student Login Required</h2>
            <p className="text-body-sm text-text-secondary">
              Please sign in with your student credentials to view your assigned CBT exams and certificates.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/student/login"
              className="inline-block w-full rounded-2xl bg-secondary px-6 py-3.5 text-sm font-semibold text-secondary-foreground hover:bg-secondary-muted"
            >
              Go to Student Login →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-text font-sans">
      <div className="mx-auto max-w-[1600px] space-y-8">
        {/* Header - No admin cross links */}
        <header className="flex flex-col gap-6 rounded-[2rem] border border-border bg-surface p-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-secondary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
                Student CBT Portal
              </span>
              <span className="text-xs text-text-muted">ID: {studentId} ({studentEmail})</span>
            </div>
            <h1 className="mt-3 text-heading-1 font-heading text-text-primary">
              Welcome back, {studentName}
            </h1>
            <p className="mt-2 text-body-md text-text-secondary">
              Access your assigned ministry courses, take timed CBT assessments, and view your verified certificates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-3.5 text-sm font-semibold text-text-secondary transition hover:bg-surface-alt"
            >
              Logout Student 🚪
            </button>
          </div>
        </header>

        {/* Student Summary KPI Cards */}
        <section className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-[1.75rem] border border-border-muted bg-surface-alt p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold uppercase tracking-[0.2em] text-text-muted">Assigned Exams</span>
              <span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-bold text-secondary">Ready</span>
            </div>
            <p className="mt-4 text-heading-1 font-heading text-text-primary">2 Exams</p>
            <p className="mt-2 text-body-sm text-text-secondary">Biblical Foundations Cohort</p>
          </div>

          <div className="rounded-[1.75rem] border border-border-muted bg-surface-alt p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold uppercase tracking-[0.2em] text-text-muted">Completed</span>
              <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">Passed</span>
            </div>
            <p className="mt-4 text-heading-1 font-heading text-text-primary">4 Courses</p>
            <p className="mt-2 text-body-sm text-text-secondary">Average Score: 92%</p>
          </div>

          <div className="rounded-[1.75rem] border border-border-muted bg-surface-alt p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold uppercase tracking-[0.2em] text-text-muted">Certificates</span>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">Issued</span>
            </div>
            <p className="mt-4 text-heading-1 font-heading text-text-primary">3 Verified</p>
            <p className="mt-2 text-body-sm text-text-secondary">Ministry Education Board</p>
          </div>
        </section>

        {/* Navigation Tabs & Student Tables */}
        <section className="rounded-[2rem] border border-border bg-surface p-6">
          <div className="flex flex-wrap gap-2 rounded-2xl bg-surface-soft p-1.5 border border-border-muted max-w-md">
            {(['exams', 'courses', 'history'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-5 py-2.5 text-sm font-semibold capitalize transition ${
                  activeTab === tab
                    ? 'bg-background text-text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab === 'exams' ? '📝 Available Exams' : tab === 'courses' ? '📚 Enrolled Courses' : '📜 Result History'}
              </button>
            ))}
          </div>

          {/* TAB 1: AVAILABLE EXAMS */}
          {activeTab === 'exams' && (
            <div className="mt-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-heading-3 font-heading text-text-primary">Your Scheduled CBT Assessments</h2>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col justify-between rounded-[1.75rem] border border-border-muted bg-surface-alt p-6">
                  <div>
                    <span className="inline-flex rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">
                      Active Assessment
                    </span>
                    <h3 className="mt-3 text-heading-4 font-heading text-text-primary">
                      Old Testament History & Prophets
                    </h3>
                    <p className="mt-2 text-body-sm text-text-secondary">
                      Comprehensive evaluation covering Genesis through Malachi, historical context, and prophetic themes.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-text-muted">
                      <span>⏱️ Duration: 45 Mins</span>
                      <span>❓ Questions: 15 MCQs</span>
                      <span>🎯 Pass Mark: 70%</span>
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-border-muted flex items-center justify-between">
                    <span className="text-xs text-text-muted">Status: Open</span>
                    <Link
                      href="/cbt"
                      className="rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-muted shadow-xs"
                    >
                      Start Assessment Now →
                    </Link>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-[1.75rem] border border-border-muted bg-surface-alt p-6">
                  <div>
                    <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      Scheduled Assessment
                    </span>
                    <h3 className="mt-3 text-heading-4 font-heading text-text-primary">
                      New Testament Epistles & Life of Christ
                    </h3>
                    <p className="mt-2 text-body-sm text-text-secondary">
                      Assessment on the Gospels, Pauline Epistles, and early church theology.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-4 text-xs font-medium text-text-muted">
                      <span>⏱️ Duration: 60 Mins</span>
                      <span>❓ Questions: 40 MCQs</span>
                      <span>🎯 Pass Mark: 70%</span>
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-border-muted flex items-center justify-between">
                    <span className="text-xs text-text-muted">Status: Scheduled</span>
                    <Link
                      href="/cbt"
                      className="rounded-2xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-text-primary transition hover:bg-surface-soft"
                    >
                      Practice Mock →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ENROLLED COURSES */}
          {activeTab === 'courses' && (
            <div className="mt-8 space-y-4">
              <h2 className="text-heading-3 font-heading text-text-primary">My Ministry Training Courses</h2>
              <div className="overflow-x-auto rounded-2xl border border-border-muted bg-surface-alt">
                <table className="w-full text-left text-sm text-text">
                  <thead className="border-b border-border bg-surface-soft text-xs uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Course Title</th>
                      <th className="px-6 py-4 font-semibold">Category</th>
                      <th className="px-6 py-4 font-semibold">Progress</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-muted">
                    <tr className="hover:bg-surface-soft/60">
                      <td className="px-6 py-4 font-semibold text-text-primary">Biblical Foundations & Theology</td>
                      <td className="px-6 py-4 text-text-secondary">Ministry Core</td>
                      <td className="px-6 py-4 font-semibold text-success">100% Completed</td>
                      <td className="px-6 py-4"><span className="rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">Active</span></td>
                    </tr>
                    <tr className="hover:bg-surface-soft/60">
                      <td className="px-6 py-4 font-semibold text-text-primary">Leadership & Church Administration</td>
                      <td className="px-6 py-4 text-text-secondary">Leadership</td>
                      <td className="px-6 py-4 font-semibold text-secondary">75% In Progress</td>
                      <td className="px-6 py-4"><span className="rounded-full bg-secondary/10 px-3 py-1 text-xs font-semibold text-secondary">Active</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: RESULT HISTORY */}
          {activeTab === 'history' && (
            <div className="mt-8 space-y-4">
              <h2 className="text-heading-3 font-heading text-text-primary">My Score History & Certificates</h2>
              <div className="overflow-x-auto rounded-2xl border border-border-muted bg-surface-alt">
                <table className="w-full text-left text-sm text-text">
                  <thead className="border-b border-border bg-surface-soft text-xs uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Exam Title</th>
                      <th className="px-6 py-4 font-semibold">Date Taken</th>
                      <th className="px-6 py-4 font-semibold">Score</th>
                      <th className="px-6 py-4 font-semibold">Result</th>
                      <th className="px-6 py-4 font-semibold text-right">Certificate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-muted">
                    <tr className="hover:bg-surface-soft/60">
                      <td className="px-6 py-4 font-semibold text-text-primary">Old Testament History & Prophets</td>
                      <td className="px-6 py-4 text-text-muted">2026-07-21</td>
                      <td className="px-6 py-4 font-semibold text-text-primary">92%</td>
                      <td className="px-6 py-4"><span className="rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">PASSED</span></td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => alert('Downloading verified certificate PDF...')}
                          className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-soft"
                        >
                          Download Certificate PDF 📜
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
