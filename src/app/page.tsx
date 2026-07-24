import Link from 'next/link';

const features = [
  {
    title: 'Curated 100-Question CSV Banks',
    description: 'Every course features an official Question Bank provided by faculty in CSV format (100 questions per course). Validated automatically before import.',
    cta: 'Admin Control Center →',
    href: '/admin/login',
    icon: '📊',
  },
  {
    title: 'Fair Exam Generation (T ÷ N)',
    description: 'Multi-course CBT exams automatically calculate equal question distribution across all uploaded courses, ensuring fair assessment.',
    cta: 'Admin Control Center →',
    href: '/admin/login',
    icon: '⚡',
  },
  {
    title: 'Unified Student CBT Assessment',
    description: 'Students experience a single, seamless, timed computer-based exam with randomized question order and instant result grading.',
    cta: 'Student Portal Login →',
    href: '/student/login',
    icon: '🎓',
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-text font-sans antialiased">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-6 py-12">
        {/* Navigation Bar */}
        <nav className="flex items-center justify-between rounded-3xl border border-border bg-surface px-8 py-5 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary text-xl text-white font-bold">
              ✝️
            </span>
            <div>
              <span className="font-heading text-heading-4 font-bold text-text-primary">FaithAssess CBT</span>
              <span className="ml-2 rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-semibold text-secondary">v2.0 Architecture</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/student/login"
              className="rounded-2xl border border-border bg-surface-soft px-5 py-2.5 text-sm font-semibold text-text-primary transition hover:bg-surface-strong"
            >
              Student Portal
            </Link>
            <Link
              href="/admin/login"
              className="rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-muted shadow-xs"
            >
              Admin Control Center
            </Link>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="overflow-hidden rounded-[2.5rem] border border-border bg-surface p-8 sm:p-14 shadow-sm">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-secondary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
                <span>⚡</span> Curated CSV Question Banks & Automatic Distribution
              </div>

              <h1 className="text-heading-1 font-heading text-text-primary sm:text-display-2 lg:text-[3.75rem] leading-tight">
                Computer-Based Testing & Examination Architecture
              </h1>

              <p className="text-body-lg text-text-secondary max-w-2xl">
                High-integrity church examination platform powered by curated 100-question CSV banks per course, automatic $T \div N$ multi-course exam distribution, and randomized student CBT assessments.
              </p>

              <div className="pt-4 flex flex-wrap items-center gap-4">
                <Link
                  href="/student/login"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-secondary px-8 py-4 text-base font-semibold text-secondary-foreground transition hover:bg-secondary-muted shadow-sm"
                >
                  🎓 Student CBT Login Portal →
                </Link>
                <Link
                  href="/admin/login"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface-soft px-8 py-4 text-base font-semibold text-text-primary transition hover:bg-surface-strong"
                >
                  🔒 Admin Control Login →
                </Link>
              </div>
            </div>

            {/* Architecture Highlights Card */}
            <div className="w-full lg:w-[440px] rounded-[2rem] bg-surface-soft p-6 border border-border space-y-6">
              <div className="rounded-[1.5rem] bg-surface p-6 border border-border-muted shadow-xs space-y-3">
                <span className="text-xs uppercase tracking-[0.25em] text-secondary font-bold">Updated Architecture</span>
                <h3 className="text-heading-3 font-heading text-text-primary">Administrative Control</h3>
                <p className="text-body-sm text-text-secondary">
                  No AI guessing or document parsing. Faculty provides curated CSV question banks. The system automatically ensures equal representation ($T \div N$) across all selected courses for every exam.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Cards Grid */}
        <section className="grid gap-8 md:grid-cols-3">
          {features.map((feature, idx) => (
            <div key={idx} className="rounded-[2rem] border border-border bg-surface p-8 space-y-4 shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-soft text-2xl border border-border">
                {feature.icon}
              </div>
              <h3 className="text-heading-3 font-heading text-text-primary">{feature.title}</h3>
              <p className="text-body-sm text-text-secondary">{feature.description}</p>
              <div className="pt-2">
                <Link href={feature.href} className="text-xs font-bold text-secondary hover:underline">
                  {feature.cta}
                </Link>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
