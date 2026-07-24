'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiClient, QuestionItem, Exam } from '@/lib/api-client';

function CBTTestContent() {
  const searchParams = useSearchParams();
  const examIdParam = searchParams ? searchParams.get('examId') : null;

  // Student Registration State
  const [isRegistered, setIsRegistered] = useState(false);
  const [fullName, setFullName] = useState('Samuel Okafor');
  const [email, setEmail] = useState('student@faith.org');
  const [studentId, setStudentId] = useState('STD-8840');
  const [regError, setRegError] = useState('');

  // CBT Exam State
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(60 * 60);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showConfirmSubmitModal, setShowConfirmSubmitModal] = useState(false);
  const [scorePercentage, setScorePercentage] = useState(0);
  const [isLoadingExam, setIsLoadingExam] = useState(true);

  // Load Session and Dynamic Exam Questions
  useEffect(() => {
    const rawSess = localStorage.getItem('faithassess_session');
    if (rawSess) {
      try {
        const sess = JSON.parse(rawSess);
        if (sess.name) setFullName(sess.name);
        if (sess.email) setEmail(sess.email);
        if (sess.studentId) setStudentId(sess.studentId);
      } catch (e) {
        // Fallthrough
      }
    }

    const loadExamPaper = async () => {
      setIsLoadingExam(true);
      try {
        const url = examIdParam ? `/api/exams/generate?examId=${examIdParam}` : '/api/exams/generate';
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.questions && data.questions.length > 0) {
            setActiveExam(data.exam);
            setQuestions(data.questions);

            const minsStr = data.exam.duration || '60 mins';
            const minsNum = parseInt(minsStr, 10) || 60;
            setSecondsRemaining(minsNum * 60);
            setIsLoadingExam(false);
            return;
          }
        }
      } catch (e) {
        // Fallback
      }

      // Client Fallback if offline
      const exams = await apiClient.getExams();
      const exam = exams[0] || {
        id: 'EXM-201',
        title: 'Comprehensive Ministry Leadership & Biblical Assessment',
        course: 'Christian Doctrine, New Testament, Old Testament, Leadership & Church Administration',
        duration: '60 mins',
        questions: 100,
        passRate: '94%',
        status: 'Active',
      };

      const allBanks = apiClient.getAllQuestionBanks();
      const courseTitles = exam.courses || Object.keys(allBanks);
      const generated = apiClient.generateExamPaperForAttempt(
        courseTitles.length > 0 ? courseTitles : ['Christian Doctrine'],
        exam.questions || 100,
        allBanks
      );

      setActiveExam(exam);
      setQuestions(generated);
      const minsNum = parseInt(exam.duration || '60', 10) || 60;
      setSecondsRemaining(minsNum * 60);
      setIsLoadingExam(false);
    };

    loadExamPaper();
  }, [examIdParam]);

  // Student Registration Validation
  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!fullName || fullName.trim().length < 2) {
      setRegError('Full Name is required.');
      return;
    }
    if (!email || !email.includes('@')) {
      setRegError('Please enter a valid email address.');
      return;
    }
    if (!studentId || studentId.trim().length < 3) {
      setRegError('Student ID / Registration Number is required.');
      return;
    }

    // Update Session
    const sessUser = { role: 'student', name: fullName, email, studentId };
    localStorage.setItem('faithassess_session', JSON.stringify(sessUser));

    setIsRegistered(true);
  };

  // Live timer countdown
  useEffect(() => {
    if (!isRegistered || isSubmitted || secondsRemaining <= 0) return;
    const timer = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRegistered, isSubmitted, secondsRemaining]);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (optionIdx: number) => {
    setUserAnswers(prev => ({ ...prev, [currentIdx]: optionIdx }));
  };

  const toggleFlag = (questionIdx: number) => {
    setFlaggedQuestions(prev => ({ ...prev, [questionIdx]: !prev[questionIdx] }));
  };

  const handleSubmitExam = async () => {
    let scoreCount = 0;
    questions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctAnswer) {
        scoreCount += 1;
      }
    });

    const finalPct = Math.round((scoreCount / (questions.length || 1)) * 100);
    const totalAllottedSecs = (parseInt(activeExam?.duration || '60', 10) || 60) * 60;
    const timeSpentMins = Math.max(1, Math.round((totalAllottedSecs - secondsRemaining) / 60));

    setScorePercentage(finalPct);
    setIsSubmitted(true);
    setShowConfirmSubmitModal(false);

    // Save result to DB
    await apiClient.submitResult({
      studentName: fullName,
      studentId: studentId,
      email: email,
      examTitle: activeExam?.title || 'Unified CBT Assessment',
      score: finalPct,
      timeTaken: `${timeSpentMins} mins`,
    });
  };

  const answeredCount = Object.keys(userAnswers).length;
  const flaggedCount = Object.values(flaggedQuestions).filter(Boolean).length;
  const currentQ = questions[currentIdx] || questions[0];

  if (isLoadingExam) {
    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <p className="text-body-md text-text-secondary animate-pulse">Generating Unified CBT Exam Paper...</p>
      </main>
    );
  }

  // 1. PRE-EXAM REGISTRATION & INSTRUCTIONS MODAL
  if (!isRegistered) {
    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-xl rounded-[2rem] border border-border bg-surface p-8 sm:p-10 shadow-xl space-y-8 my-8">
          <div className="text-center space-y-2">
            <span className="inline-flex rounded-full bg-secondary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
              Official CBT Assessment
            </span>
            <h1 className="text-heading-2 font-heading text-text-primary">
              {activeExam?.title || 'Unified CBT Examination'}
            </h1>
            <p className="text-body-sm text-text-secondary">
              Enter your student details to begin your computer-based examination.
            </p>
          </div>

          {regError && (
            <div className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-xs font-semibold text-danger">
              ⚠️ {regError}
            </div>
          )}

          {/* Instructions Box */}
          <div className="rounded-2xl border border-border bg-surface-soft p-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">📌 Examination Instructions</h3>
            <ul className="text-xs text-text-secondary space-y-2 list-disc pl-4">
              <li><strong>Total Questions:</strong> {questions.length} questions dynamically selected across courses.</li>
              <li><strong>Time Allowed:</strong> {activeExam?.duration || '60 mins'}. The countdown timer will start immediately upon clicking &quot;Start Examination&quot;.</li>
              <li><strong>Navigation:</strong> You can navigate between questions, flag questions for later review, and update your answers anytime before final submission.</li>
              <li><strong>Auto-Submit:</strong> When the countdown reaches 00:00, your exam will submit automatically.</li>
            </ul>
          </div>

          <form onSubmit={handleStartExam} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-semibold text-text-primary">
              <span>Full Name *</span>
              <input
                required
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-secondary"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-text-primary">
              <span>Email Address *</span>
              <input
                required
                type="email"
                placeholder="student@faith.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-secondary"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-text-primary">
              <span>Student ID / Registration Number *</span>
              <input
                required
                type="text"
                placeholder="STD-8840"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-2xl border border-border bg-background px-4 py-3.5 text-sm text-text outline-none focus:border-secondary"
              />
            </label>

            <button
              type="submit"
              className="w-full rounded-2xl bg-secondary py-4 text-sm font-semibold text-secondary-foreground transition hover:bg-secondary-muted shadow-sm"
            >
              Start Examination Now →
            </button>
          </form>
        </div>
      </main>
    );
  }

  // 2. SUBMITTED COMPLETION RESULT SCREEN
  if (isSubmitted) {
    const isPass = scorePercentage >= (activeExam?.config?.passingScorePct || 70);

    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-xl rounded-[2.5rem] border border-border bg-surface p-8 sm:p-12 shadow-2xl text-center space-y-8">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success/10 text-4xl">
            {isPass ? '🎓' : '📝'}
          </div>

          <div className="space-y-3">
            <span className="rounded-full bg-secondary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-secondary">
              Examination Completed
            </span>
            <h1 className="text-heading-2 font-heading text-text-primary">
              Thank You, {fullName}!
            </h1>
            <p className="text-body-sm text-text-secondary">
              Your examination paper has been successfully submitted and recorded.
            </p>
          </div>

          <div className="rounded-[2rem] border border-border bg-surface-soft p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border-muted pb-3 text-xs text-text-muted">
              <span>Exam Title</span>
              <span className="font-semibold text-text-primary max-w-xs truncate">{activeExam?.title}</span>
            </div>

            <div className="flex items-center justify-between border-b border-border-muted pb-3 text-xs text-text-muted">
              <span>Student ID</span>
              <span className="font-mono font-bold text-secondary">{studentId}</span>
            </div>

            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Registered Email</span>
              <span className="font-semibold text-text-primary">{email}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-secondary/10 p-5 border border-secondary/30 text-xs font-semibold text-secondary space-y-1">
            <p className="font-bold">📧 Results Notification Sent!</p>
            <p className="text-text-secondary">
              Detailed breakdown and official grade statement have been dispatched to <strong>{email}</strong>.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/student"
              className="inline-block w-full rounded-2xl bg-secondary py-4 text-sm font-semibold text-white transition hover:bg-secondary-muted shadow-xs"
            >
              Return to Student Portal →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // 3. UNIFIED CBT EXAM SCREEN
  return (
    <main className="min-h-screen bg-background text-text font-sans antialiased">
      {/* Top Fixed CBT Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface/95 px-8 py-4 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary text-xl text-white font-bold">
            ✝️
          </span>
          <div>
            <h1 className="font-heading text-heading-4 font-bold text-text-primary">
              {activeExam?.title || 'Unified CBT Examination'}
            </h1>
            <p className="text-xs text-text-muted">
              Candidate: <strong>{fullName}</strong> ({studentId})
            </p>
          </div>
        </div>

        {/* Live Timer */}
        <div className="flex items-center gap-6">
          <div className={`flex items-center gap-3 rounded-2xl px-5 py-2.5 font-mono text-lg font-bold shadow-xs ${
            secondsRemaining < 300 ? 'bg-danger/15 text-danger animate-pulse border border-danger/40' : 'bg-surface-soft text-secondary border border-border'
          }`}>
            <span>⏱️</span>
            <span>{formatTimer(secondsRemaining)}</span>
          </div>

          <button
            onClick={() => setShowConfirmSubmitModal(true)}
            className="rounded-2xl bg-success px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 shadow-xs"
          >
            Submit Exam ✓
          </button>
        </div>
      </header>

      {/* CBT Body Layout */}
      <div className="mx-auto flex max-w-[1600px] flex-col gap-8 p-6 lg:flex-row lg:p-8">
        {/* Question Area */}
        <div className="flex-1 space-y-6">
          {/* Question Card */}
          <div className="rounded-[2.5rem] border border-border bg-surface p-8 sm:p-10 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-border-muted pb-4">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-secondary/10 px-4 py-1.5 text-xs font-bold text-secondary">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                {flaggedQuestions[currentIdx] && (
                  <span className="rounded-full bg-warning/15 px-3 py-1 text-xs font-bold text-warning">
                    🚩 Flagged for Review
                  </span>
                )}
              </div>

              <button
                onClick={() => toggleFlag(currentIdx)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition border ${
                  flaggedQuestions[currentIdx]
                    ? 'border-warning bg-warning/10 text-warning font-bold'
                    : 'border-border bg-surface-soft text-text-secondary hover:bg-surface-strong'
                }`}
              >
                {flaggedQuestions[currentIdx] ? '🚩 Unflag Question' : '🏳️ Flag Question'}
              </button>
            </div>

            {currentQ && (
              <div className="space-y-6">
                <h2 className="text-heading-3 font-heading text-text-primary leading-snug">
                  {currentQ.question}
                </h2>

                <div className="space-y-3 pt-2">
                  {currentQ.options.map((option, optIdx) => {
                    const isSelected = userAnswers[currentIdx] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelectOption(optIdx)}
                        className={`w-full flex items-center justify-between rounded-2xl border p-5 text-left text-sm font-medium transition ${
                          isSelected
                            ? 'border-secondary bg-secondary/10 text-secondary font-bold shadow-xs'
                            : 'border-border bg-surface-soft text-text-secondary hover:border-secondary/40 hover:bg-surface-strong'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-xl font-bold text-xs ${
                            isSelected ? 'bg-secondary text-white' : 'bg-surface text-text-muted border border-border'
                          }`}>
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{option}</span>
                        </div>
                        {isSelected && <span className="text-secondary font-bold">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Navigation Control Buttons */}
          <div className="flex items-center justify-between">
            <button
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
              className="rounded-2xl border border-border bg-surface px-6 py-3.5 text-sm font-semibold text-text-primary transition hover:bg-surface-soft disabled:opacity-30"
            >
              ← Previous Question
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
                className="rounded-2xl bg-secondary px-8 py-3.5 text-sm font-semibold text-secondary-foreground transition hover:bg-secondary-muted shadow-xs"
              >
                Next Question →
              </button>
            ) : (
              <button
                onClick={() => setShowConfirmSubmitModal(true)}
                className="rounded-2xl bg-success px-8 py-3.5 text-sm font-semibold text-white hover:opacity-90 shadow-xs"
              >
                Finish & Submit Exam ✓
              </button>
            )}
          </div>
        </div>

        {/* Side Question Matrix Palette */}
        <div className="w-full lg:w-80 space-y-6">
          <div className="rounded-[2rem] border border-border bg-surface p-6 space-y-6 shadow-sm">
            <h3 className="text-heading-4 font-heading text-text-primary">Question Matrix</h3>

            <div className="grid grid-cols-2 gap-3 text-xs font-medium">
              <div className="rounded-xl bg-secondary/10 p-3 text-secondary text-center">
                <span className="block text-lg font-bold">{answeredCount}</span> Answered
              </div>
              <div className="rounded-xl bg-warning/10 p-3 text-warning text-center">
                <span className="block text-lg font-bold">{flaggedCount}</span> Flagged
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 max-h-80 overflow-y-auto pr-1">
              {questions.map((_, idx) => {
                const isAns = userAnswers[idx] !== undefined;
                const isFlag = flaggedQuestions[idx];
                const isCurr = currentIdx === idx;

                let btnStyle = 'border-border bg-surface-soft text-text-muted';
                if (isAns) btnStyle = 'border-secondary bg-secondary text-white font-bold';
                if (isFlag) btnStyle = 'border-warning bg-warning text-white font-bold';
                if (isCurr) btnStyle += ' ring-2 ring-primary ring-offset-2';

                return (
                  <button
                    key={idx}
                    onClick={() => setCurrentIdx(idx)}
                    className={`flex h-10 w-full items-center justify-center rounded-xl text-xs font-semibold transition border ${btnStyle}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* CONFIRM SUBMISSION MODAL */}
      {showConfirmSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[2.5rem] border border-border bg-surface p-8 shadow-2xl space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warning/10 text-3xl">
              ⚠️
            </div>

            <div className="space-y-2">
              <h3 className="text-heading-3 font-heading text-text-primary">Submit Examination?</h3>
              <p className="text-body-sm text-text-secondary">
                You have answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions.
                {questions.length - answeredCount > 0 && (
                  <span className="block text-warning font-semibold mt-1">
                    Warning: You have {questions.length - answeredCount} unanswered questions!
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setShowConfirmSubmitModal(false)}
                className="rounded-2xl border border-border px-6 py-3 text-sm font-semibold text-text-secondary hover:bg-surface-soft"
              >
                Continue Test
              </button>
              <button
                onClick={handleSubmitExam}
                className="rounded-2xl bg-success px-7 py-3 text-sm font-semibold text-white hover:opacity-90 shadow-sm"
              >
                Yes, Submit Final Paper ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function CBTTestScreen() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center p-6 text-text-secondary">Loading CBT Examination Paper...</div>}>
      <CBTTestContent />
    </Suspense>
  );
}
