'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiClient, Course, Exam, Result, QuestionItem, calculateQuestionDistribution } from '@/lib/api-client';
import { parseAndValidateCSV, generateSample100QuestionCSV } from '@/lib/csv-parser';

type AdminSection = 'overview' | 'courses' | 'question-banks' | 'exams' | 'analytics';

type AdminDashboardShellProps = {
  section: AdminSection;
};

const sidebarItems: { id: AdminSection; title: string; description: string; href: string }[] = [
  { id: 'overview', title: 'Overview', description: 'Dashboard summary and quick actions', href: '/admin/overview' },
  { id: 'courses', title: 'Courses', description: 'Manage uploaded course banks', href: '/admin/courses' },
  { id: 'question-banks', title: 'Question Banks', description: 'Inspect and edit course questions', href: '/admin/question-banks' },
  { id: 'exams', title: 'Exams', description: 'Configure multi-course CBT exams', href: '/admin/exams' },
  { id: 'analytics', title: 'Analytics', description: 'Review student CBT results', href: '/admin/analytics' },
];

export default function AdminDashboardShell({ section }: AdminDashboardShellProps) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<AdminSection>(section);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [selectedBankCourse, setSelectedBankCourse] = useState<Course | null>(null);
  const [questionBankItems, setQuestionBankItems] = useState<QuestionItem[]>([]);
  const [questionStatusFilter, setQuestionStatusFilter] = useState<'All' | 'Approved' | 'Pending Review' | 'Rejected'>('All');

  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [isNewQuestionModalOpen, setIsNewQuestionModalOpen] = useState(false);
  const [newQText, setNewQText] = useState('');
  const [newQOptA, setNewQOptA] = useState('');
  const [newQOptB, setNewQOptB] = useState('');
  const [newQOptC, setNewQOptC] = useState('');
  const [newQOptD, setNewQOptD] = useState('');
  const [newQKey, setNewQKey] = useState(0);
  const [newQDifficulty, setNewQDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');

  const [activeMenuCourseId, setActiveMenuCourseId] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCourseNumber, setEditCourseNumber] = useState('');
  const [editLecturerName, setEditLecturerName] = useState('');

  const [isNewCourseModalOpen, setIsNewCourseModalOpen] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseLecturer, setNewCourseLecturer] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [selectedCSVFile, setSelectedCSVFile] = useState<File | null>(null);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);

  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamDescription, setNewExamDescription] = useState('');
  const [selectedCourseTitles, setSelectedCourseTitles] = useState<string[]>([]);
  const [newExamDuration, setNewExamDuration] = useState('60');
  const [newExamTargetTotal, setNewExamTargetTotal] = useState(100);
  const [newExamPassScore, setNewExamPassScore] = useState(70);
  const [newExamStartDate, setNewExamStartDate] = useState('2026-07-22');
  const [newExamEndDate, setNewExamEndDate] = useState('2026-12-31');
  const [newExamStatus, setNewExamStatus] = useState<'Active' | 'Scheduled' | 'Closed'>('Active');

  const [resultFilterCourse, setResultFilterCourse] = useState('All');
  const [resultFilterStatus, setResultFilterStatus] = useState('All');

  useEffect(() => {
    setActiveSection(section);
  }, [section]);

  useEffect(() => {
    const rawSess = localStorage.getItem('faithassess_session');
    if (rawSess) {
      try {
        const sess = JSON.parse(rawSess);
        if (sess && sess.role === 'admin') {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        setIsAuthenticated(false);
      }
    } else {
      setIsAuthenticated(false);
    }

    const loadData = async () => {
      const [cList, eList, rList] = await Promise.all([
        apiClient.getCourses(),
        apiClient.getExams(),
        apiClient.getResults(),
      ]);
      setCourses(cList);
      setExams(eList);
      setResults(rList);

      if (cList.length > 0) {
        setSelectedBankCourse(cList[0]);
        setQuestionBankItems(apiClient.getQuestionsForCourse(cList[0].title));
      }
      setIsLoaded(true);
    };

    loadData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('faithassess_session');
    router.push('/admin/login');
  };

  const handleSelectBankCourse = (course: Course) => {
    setSelectedBankCourse(course);
    setQuestionBankItems(apiClient.getQuestionsForCourse(course.title));
  };

  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvErrors([]);
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedCSVFile(file);

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          const validation = parseAndValidateCSV(text);
          if (!validation.isValid) {
            setCsvErrors(validation.errors);
          }
        }
      };
      reader.readAsText(file);
    }
  };

  const handleDownloadSampleCSV = () => {
    const titleToUse = newCourseTitle.trim() || 'Christian Doctrine';
    const csvContent = generateSample100QuestionCSV(titleToUse);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${titleToUse.replace(/\s+/g, '_')}_100_Question_Bank.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateCourseWithCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    setCsvErrors([]);

    if (!newCourseTitle.trim()) {
      setCsvErrors(['Course Title is required']);
      return;
    }
    if (!newCourseLecturer.trim()) {
      setCsvErrors(['Lecturer Name is required']);
      return;
    }
    if (!selectedCSVFile) {
      setCsvErrors(['CSV File is required (must contain exactly 100 questions)']);
      return;
    }

    setIsCreatingCourse(true);

    const res = await apiClient.uploadCourseCSV(
      newCourseTitle.trim(),
      newCourseLecturer.trim(),
      newCourseCode.trim(),
      selectedCSVFile
    );

    setIsCreatingCourse(false);

    if (res.success && res.course && res.questions) {
      const updatedCourses = await apiClient.getCourses();
      setCourses(updatedCourses);
      setSelectedBankCourse(res.course);
      setQuestionBankItems(res.questions);
      setIsNewCourseModalOpen(false);
      setNewCourseTitle('');
      setNewCourseLecturer('');
      setNewCourseCode('');
      setSelectedCSVFile(null);
      setCsvErrors([]);
    } else {
      setCsvErrors(res.errors || ['Failed to import course CSV']);
    }
  };

  const handleToggleExamCourse = (courseTitle: string) => {
    if (selectedCourseTitles.includes(courseTitle)) {
      setSelectedCourseTitles(selectedCourseTitles.filter((t) => t !== courseTitle));
    } else {
      setSelectedCourseTitles([...selectedCourseTitles, courseTitle]);
    }
  };

  const handleSaveMultiCourseExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCourseTitles.length === 0) {
      alert('Please select at least one course for the examination.');
      return;
    }

    const newExam: Exam = {
      id: `EXM-${Math.floor(205 + Math.random() * 800)}`,
      title: newExamTitle || 'Comprehensive CBT Examination',
      description: newExamDescription,
      course: selectedCourseTitles.join(', '),
      courses: selectedCourseTitles,
      duration: `${newExamDuration} mins`,
      questions: newExamTargetTotal,
      passRate: '100%',
      status: newExamStatus,
      config: {
        passingScorePct: newExamPassScore,
        shuffleQuestions: true,
        shuffleOptions: true,
        randomizeSelection: true,
        allowReview: true,
        allowBack: true,
        autoSubmit: true,
        startDate: newExamStartDate,
        endDate: newExamEndDate,
        active: newExamStatus === 'Active',
        generateCert: true,
      },
    };

    const updated = [newExam, ...exams];
    setExams(updated);
    await apiClient.saveExams(updated);
    setIsExamModalOpen(false);
    setNewExamTitle('');
    setNewExamDescription('');
    setSelectedCourseTitles([]);
  };

  const handleSaveEditedQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBankCourse || !editingQuestion) return;

    apiClient.editQuestion(selectedBankCourse.title, editingQuestion);
    setQuestionBankItems(apiClient.getQuestionsForCourse(selectedBankCourse.title));
    setEditingQuestion(null);
  };

  const handleCreateManualQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBankCourse || !newQText || !newQOptA || !newQOptB) return;

    apiClient.addManualQuestion(selectedBankCourse.title, {
      question: newQText,
      options: [newQOptA, newQOptB, newQOptC || 'Option C', newQOptD || 'Option D'],
      correctAnswer: newQKey,
      status: 'Approved',
      difficulty: newQDifficulty,
      moduleTag: 'Manual Question',
    });

    setQuestionBankItems(apiClient.getQuestionsForCourse(selectedBankCourse.title));
    setIsNewQuestionModalOpen(false);
    setNewQText('');
    setNewQOptA('');
    setNewQOptB('');
    setNewQOptC('');
    setNewQOptD('');
  };

  const openEditTitleModal = (course: Course) => {
    setEditingCourse(course);
    setEditTitle(course.title);
    setEditCourseNumber(course.id);
    setEditLecturerName(course.lecturerName || 'Faculty Lecturer');
    setActiveMenuCourseId(null);
  };

  const handleSaveTitleAndNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    const updated = courses.map((c) => (c.id === editingCourse.id ? { ...c, title: editTitle, id: editCourseNumber, lecturerName: editLecturerName } : c));
    setCourses(updated);
    await apiClient.saveCourses(updated);
    setEditingCourse(null);
  };

  const openDeleteModal = (course: Course) => {
    setDeletingCourse(course);
    setActiveMenuCourseId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    const updated = courses.filter((c) => c.id !== deletingCourse.id);
    setCourses(updated);
    await apiClient.saveCourses(updated);
    setDeletingCourse(null);
    if (selectedBankCourse?.id === deletingCourse.id) {
      setSelectedBankCourse(updated[0] || null);
      setQuestionBankItems(updated[0] ? apiClient.getQuestionsForCourse(updated[0].title) : []);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Result ID', 'Student Name', 'Student ID', 'Email', 'Exam Title', 'Score %', 'Outcome', 'Time Taken', 'Date Submitted'];
    const rows = results.map((r) => [
      r.id,
      `"${r.studentName}"`,
      r.studentId,
      r.email,
      `"${r.examTitle}"`,
      r.score,
      r.status,
      r.timeTaken || '30 mins',
      r.submittedAt,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FaithAssess_CBT_Results_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isLoaded || isAuthenticated === null) {
    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <p className="text-body-md text-text-secondary animate-pulse">Loading FaithAssess Admin Control...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-background text-text flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md rounded-[2rem] border border-danger/30 bg-surface p-8 text-center shadow-lg space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-3xl">🔒</div>
          <div className="space-y-2">
            <h2 className="text-heading-3 font-heading text-text-primary">Admin Access Required</h2>
            <p className="text-body-sm text-text-secondary">This portal is restricted to authorized administrators. Please log in through the admin sign-in page.</p>
          </div>
          <div className="pt-2">
            <Link href="/admin/login" className="inline-block w-full rounded-2xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary-muted">
              Login as Admin →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const filteredCourses = courses.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.lecturerName || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredExams = exams.filter((e) =>
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.course.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredResults = results.filter((r) => {
    const matchesCourse = resultFilterCourse === 'All' || r.examTitle.includes(resultFilterCourse);
    const matchesStatus = resultFilterStatus === 'All' || r.status === resultFilterStatus;
    return matchesCourse && matchesStatus;
  });

  const examDistributionPreview = calculateQuestionDistribution(
    selectedCourseTitles.length > 0 ? selectedCourseTitles : courses.map((c) => c.title),
    newExamTargetTotal
  );

  const sectionHeader = {
    overview: 'Overview',
    courses: 'Courses',
    'question-banks': 'Question Banks',
    exams: 'Exams',
    analytics: 'Analytics',
  }[activeSection];

  const sectionDescription = {
    overview: 'Summary and quick access to every admin area.',
    courses: 'Upload, inspect, and manage all uploaded course banks.',
    'question-banks': 'Review and refine questions stored in official banks.',
    exams: 'Create multi-course CBT examinations with fair distribution.',
    analytics: 'Analyze student exam submissions and performance.',
  }[activeSection];

  return (
    <main className="min-h-screen bg-background text-text font-sans px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto grid max-w-[1600px] gap-8 xl:grid-cols-[300px_1fr]">
        <aside className="order-2 xl:order-1">
          <div className="sticky top-8 space-y-6 rounded-[2rem] border border-border bg-surface p-6 shadow-sm">
            <div className="space-y-4">
              <div className="rounded-3xl bg-primary/5 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Admin Navigation</p>
                <h2 className="mt-3 text-heading-4 font-heading text-text-primary">FaithAssess Control</h2>
                <p className="mt-2 text-sm text-text-secondary">Use the sidebar to switch between the admin sections for easier navigation.</p>
              </div>
              <div className="space-y-3">
                {sidebarItems.map((item) => {
                  const active = item.id === activeSection;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`block rounded-3xl border px-4 py-4 transition ${
                        active ? 'border-primary bg-primary/10 text-primary shadow-sm' : 'border-border bg-surface text-text-primary hover:border-primary hover:bg-surface-soft'
                      }`}
                    >
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="mt-1 text-xs text-text-secondary">{item.description}</p>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[2rem] border border-border bg-surface-soft p-5 text-sm text-text-secondary">
              <p className="font-semibold text-text-primary">Quick actions</p>
              <div className="mt-4 space-y-3 text-xs">
                <button onClick={() => setIsNewCourseModalOpen(true)} className="w-full rounded-2xl bg-secondary px-4 py-3 text-left font-semibold text-white hover:bg-secondary-muted">
                  + Upload Course CSV
                </button>
                <button onClick={() => { setSelectedCourseTitles(courses.map((c) => c.title)); setIsExamModalOpen(true); }} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-left font-semibold text-text-primary hover:bg-surface-soft">
                  + Configure Exam
                </button>
                <button onClick={handleLogout} className="w-full rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3 text-left font-semibold text-danger hover:bg-danger/20">
                  Logout Admin
                </button>
              </div>
            </div>
          </div>
        </aside>

        <section className="order-1 xl:order-2 space-y-6">
          <header className="rounded-[2rem] border border-border bg-surface p-8 shadow-xs">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-secondary">{sectionHeader}</span>
                <h1 className="mt-3 text-heading-2 font-heading text-text-primary">{sectionHeader} Dashboard</h1>
                <p className="mt-2 max-w-3xl text-sm text-text-secondary">{sectionDescription}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => setSearchQuery('')} className="rounded-2xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-text-secondary hover:bg-surface-soft">Clear Search</button>
                <button onClick={() => setIsNewCourseModalOpen(true)} className="rounded-2xl bg-secondary px-5 py-3 text-sm font-semibold text-white hover:bg-secondary-muted">+ Add Course</button>
                <button onClick={() => { setSelectedCourseTitles(courses.map((c) => c.title)); setIsExamModalOpen(true); }} className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-muted">+ New Exam</button>
              </div>
            </div>
          </header>

          <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
            <div className="space-y-6">
              {activeSection === 'overview' && (
                <div className="space-y-8">
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-[2rem] border border-border bg-surface p-6">
                      <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Courses</p>
                      <p className="mt-4 text-heading-3 font-heading text-text-primary">{courses.length}</p>
                      <p className="mt-2 text-sm text-text-secondary">Uploaded course banks available for exam generation.</p>
                    </div>
                    <div className="rounded-[2rem] border border-border bg-surface p-6">
                      <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Exams</p>
                      <p className="mt-4 text-heading-3 font-heading text-text-primary">{exams.length}</p>
                      <p className="mt-2 text-sm text-text-secondary">Active or scheduled CBT papers ready for students.</p>
                    </div>
                    <div className="rounded-[2rem] border border-border bg-surface p-6">
                      <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Submissions</p>
                      <p className="mt-4 text-heading-3 font-heading text-text-primary">{results.length}</p>
                      <p className="mt-2 text-sm text-text-secondary">Student performance records captured by the system.</p>
                    </div>
                    <div className="rounded-[2rem] border border-border bg-surface p-6">
                      <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Question Banks</p>
                      <p className="mt-4 text-heading-3 font-heading text-text-primary">{courses.reduce((total, course) => total + apiClient.getQuestionsForCourse(course.title).length, 0)}</p>
                      <p className="mt-2 text-sm text-text-secondary">Total questions across all current course banks.</p>
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-border bg-surface p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-heading-4 font-heading text-text-primary">Ready Admin Sections</h2>
                        <p className="mt-2 text-sm text-text-secondary">Jump to the section you want to manage.</p>
                      </div>
                      <div className="inline-flex rounded-2xl bg-primary/10 px-4 py-2 text-xs font-semibold text-primary">Use the left sidebar</div>
                    </div>

                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      {sidebarItems.slice(1).map((item) => (
                        <Link key={item.id} href={item.href} className="rounded-3xl border border-border bg-background p-5 transition hover:border-primary hover:bg-surface-soft">
                          <p className="text-sm font-semibold text-text-primary">{item.title}</p>
                          <p className="mt-2 text-xs text-text-secondary">{item.description}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'courses' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4 rounded-[2rem] border border-border bg-surface p-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Curated Courses</p>
                      <h2 className="mt-3 text-heading-4 font-heading text-text-primary">Courses Catalog</h2>
                    </div>
                    <div className="text-sm text-text-secondary">Search and manage all course banks uploaded through CSV import.</div>
                  </div>

                  <div className="overflow-x-auto rounded-[2rem] border border-border bg-surface-alt">
                    <table className="w-full text-left text-sm text-text">
                      <thead className="border-b border-border bg-surface-soft text-xs uppercase tracking-wider text-text-muted">
                        <tr>
                          <th className="px-6 py-4 font-semibold">Course Code</th>
                          <th className="px-6 py-4 font-semibold">Course Title</th>
                          <th className="px-6 py-4 font-semibold">Lecturer</th>
                          <th className="px-6 py-4 font-semibold">Bank Size</th>
                          <th className="px-6 py-4 font-semibold">Status</th>
                          <th className="px-6 py-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-muted">
                        {filteredCourses.map((course) => (
                          <tr key={course.id} className="transition hover:bg-surface-soft/60">
                            <td className="px-6 py-4 font-mono text-xs font-semibold text-text-muted">{course.courseCode || course.id}</td>
                            <td className="px-6 py-4 font-semibold text-text-primary">{course.title}</td>
                            <td className="px-6 py-4 text-xs font-medium text-text-secondary">{course.lecturerName || 'Faculty Lecturer'}</td>
                            <td className="px-6 py-4 text-xs">{course.questionsCount || 100} Qs</td>
                            <td className="px-6 py-4">
                              <span className="inline-flex rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">{course.status}</span>
                            </td>
                            <td className="px-6 py-4 text-right relative">
                              <div className="relative inline-block text-left">
                                <button onClick={() => setActiveMenuCourseId(activeMenuCourseId === course.id ? null : course.id)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-lg font-bold text-text-secondary hover:bg-surface-soft hover:text-text-primary">•••</button>
                                {activeMenuCourseId === course.id && (
                                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-surface p-2 shadow-2xl z-40 text-left space-y-1">
                                    <button onClick={() => openEditTitleModal(course)} className="w-full rounded-xl px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-soft">✏️ Edit</button>
                                    <button onClick={() => { handleSelectBankCourse(course); router.push('/admin/question-banks'); setActiveMenuCourseId(null); }} className="w-full rounded-xl px-3 py-2 text-xs font-semibold text-secondary hover:bg-secondary/10">📖 View Bank</button>
                                    <button onClick={() => openDeleteModal(course)} className="w-full rounded-xl px-3 py-2 text-xs font-semibold text-danger hover:bg-danger/10">🗑️ Delete</button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeSection === 'question-banks' && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-[2rem] border border-border bg-surface p-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Official Question Banks</p>
                      <h2 className="mt-3 text-heading-4 font-heading text-text-primary">Question Bank Manager</h2>
                      <p className="mt-2 text-sm text-text-secondary">Inspect and edit course questions stored in Prisma.</p>
                    </div>
                    <button onClick={() => setIsNewQuestionModalOpen(true)} className="rounded-2xl bg-secondary px-5 py-3 text-sm font-semibold text-white hover:bg-secondary-muted">+ Add Manual Question</button>
                  </div>

                  {courses.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-3">
                        {courses.map((course) => (
                          <button key={course.id} onClick={() => handleSelectBankCourse(course)} className={`rounded-2xl px-5 py-3 text-xs font-semibold transition border ${selectedBankCourse?.id === course.id ? 'border-secondary bg-secondary/10 text-secondary font-bold' : 'border-border bg-surface-alt text-text-secondary hover:bg-surface-soft'}`}>
                            📚 {course.title} ({apiClient.getQuestionsForCourse(course.title).length})
                          </button>
                        ))}
                      </div>

                      <div className="rounded-[2rem] border border-border bg-surface-soft p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-xs font-semibold text-text-muted">Active Bank</p>
                            <p className="mt-1 text-sm font-semibold text-text-primary">{selectedBankCourse?.title || 'Choose a course bank'}</p>
                          </div>
                          <button onClick={handleDownloadSampleCSV} className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-soft">⬇️ Download Sample CSV</button>
                        </div>
                      </div>

                      {questionBankItems.length > 0 ? (
                        <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2">
                          {questionBankItems.map((q, idx) => (
                            <div key={q.id || idx} className="rounded-2xl border border-border bg-surface-alt p-6 shadow-xs">
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-muted pb-3">
                                <div className="flex items-center gap-3 text-xs text-text-muted">
                                  <span className="font-semibold">Question #{idx + 1}</span>
                                  <span className="rounded-full bg-success/15 px-3 py-1 text-success">Approved</span>
                                  <span className="rounded-full border border-border-muted bg-surface px-3 py-1 text-xs text-text-secondary">{q.difficulty || 'Medium'}</span>
                                </div>
                                <button onClick={() => setEditingQuestion(q)} className="rounded-xl border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-soft">Edit</button>
                              </div>
                              <p className="mt-4 text-body-md font-semibold text-text-primary">{q.question}</p>
                              <div className="grid grid-cols-2 gap-3 text-xs">
                                {q.options.map((opt, optIdx) => (
                                  <div key={optIdx} className={`rounded-xl p-3 border ${optIdx === q.correctAnswer ? 'border-success bg-success/10 text-success font-bold' : 'border-border bg-surface text-text-secondary'}`}>
                                    {String.fromCharCode(65 + optIdx)}. {opt}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-[2rem] border border-dashed border-border-muted bg-surface-soft p-10 text-center text-text-secondary">No questions available yet for this course bank.</div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-[2rem] border border-dashed border-border-muted bg-surface-soft p-10 text-center text-text-secondary">No course banks available yet. Upload a course CSV to begin.</div>
                  )}
                </div>
              )}

              {activeSection === 'exams' && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-[2rem] border border-border bg-surface p-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Multi-Course CBT Exams</p>
                      <h2 className="mt-3 text-heading-4 font-heading text-text-primary">Exam Configuration</h2>
                      <p className="mt-2 text-sm text-text-secondary">Create fair exams by distributing questions evenly across selected courses.</p>
                    </div>
                    <button disabled={courses.length === 0} onClick={() => { setSelectedCourseTitles(courses.map((c) => c.title)); setIsExamModalOpen(true); }} className="rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-muted disabled:opacity-40">+ Configure New Exam</button>
                  </div>

                  {filteredExams.length === 0 ? (
                    <div className="rounded-[2rem] border border-dashed border-border-muted bg-surface-soft p-10 text-center text-text-secondary">No exams configured yet. Add courses and configure a new exam to populate this list.</div>
                  ) : (
                    <div className="overflow-x-auto rounded-[2rem] border border-border bg-surface-alt">
                      <table className="w-full text-left text-sm text-text">
                        <thead className="border-b border-border bg-surface-soft text-xs uppercase tracking-wider text-text-muted">
                          <tr>
                            <th className="px-6 py-4 font-semibold">Exam ID</th>
                            <th className="px-6 py-4 font-semibold">Title</th>
                            <th className="px-6 py-4 font-semibold">Courses</th>
                            <th className="px-6 py-4 font-semibold">Duration</th>
                            <th className="px-6 py-4 font-semibold">Questions</th>
                            <th className="px-6 py-4 font-semibold">Pass %</th>
                            <th className="px-6 py-4 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-muted">
                          {filteredExams.map((exam) => (
                            <tr key={exam.id} className="transition hover:bg-surface-soft/60">
                              <td className="px-6 py-4 font-mono text-xs font-semibold text-text-muted">{exam.id}</td>
                              <td className="px-6 py-4 font-semibold text-text-primary">{exam.title}</td>
                              <td className="px-6 py-4 text-xs text-text-secondary truncate max-w-[20ch]">{exam.course}</td>
                              <td className="px-6 py-4 text-text-secondary">{exam.duration}</td>
                              <td className="px-6 py-4 font-semibold text-secondary">{exam.questions || 100} Qs</td>
                              <td className="px-6 py-4 font-semibold text-success">{exam.config?.passingScorePct || 70}%</td>
                              <td className="px-6 py-4 text-right">
                                <Link href={`/cbt?examId=${exam.id}`} className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10">Launch</Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeSection === 'analytics' && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-[2rem] border border-border bg-surface p-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-secondary">Assessment Analytics</p>
                      <h2 className="mt-3 text-heading-4 font-heading text-text-primary">Student CBT Results</h2>
                      <p className="mt-2 text-sm text-text-secondary">Review results, download submissions, and filter by course or status.</p>
                    </div>
                    <button onClick={handleExportCSV} className="rounded-2xl bg-success px-5 py-3 text-sm font-semibold text-white hover:bg-success/90">Export CSV</button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="rounded-[2rem] border border-border bg-surface p-4 text-xs font-semibold text-text-primary">
                      Course Filter
                      <select value={resultFilterCourse} onChange={(e) => setResultFilterCourse(e.target.value)} className="mt-3 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text outline-none">
                        <option>All</option>
                        {courses.map((course) => (
                          <option key={course.id} value={course.title}>{course.title}</option>
                        ))}
                      </select>
                    </label>
                    <label className="rounded-[2rem] border border-border bg-surface p-4 text-xs font-semibold text-text-primary">
                      Status Filter
                      <select value={resultFilterStatus} onChange={(e) => setResultFilterStatus(e.target.value)} className="mt-3 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text outline-none">
                        <option>All</option>
                        <option>Passed</option>
                        <option>Failed</option>
                        <option>Pending</option>
                      </select>
                    </label>
                  </div>

                  {filteredResults.length === 0 ? (
                    <div className="rounded-[2rem] border border-dashed border-border-muted bg-surface-soft p-10 text-center text-text-secondary">No student submissions recorded yet. Student exam results will appear here in real time.</div>
                  ) : (
                    <div className="overflow-x-auto rounded-[2rem] border border-border bg-surface-alt">
                      <table className="w-full text-left text-sm text-text">
                        <thead className="border-b border-border bg-surface-soft text-xs uppercase tracking-wider text-text-muted">
                          <tr>
                            <th className="px-6 py-4 font-semibold">Ref ID</th>
                            <th className="px-6 py-4 font-semibold">Student Name</th>
                            <th className="px-6 py-4 font-semibold">Student ID</th>
                            <th className="px-6 py-4 font-semibold">Email</th>
                            <th className="px-6 py-4 font-semibold">Exam Title</th>
                            <th className="px-6 py-4 font-semibold">Submitted Date</th>
                            <th className="px-6 py-4 font-semibold">Score</th>
                            <th className="px-6 py-4 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-muted">
                          {filteredResults.map((result) => (
                            <tr key={result.id} className="transition hover:bg-surface-soft/60">
                              <td className="px-6 py-4 font-mono text-xs font-semibold text-text-muted">{result.id}</td>
                              <td className="px-6 py-4 font-semibold text-text-primary">{result.studentName}</td>
                              <td className="px-6 py-4 text-xs font-bold text-secondary">{result.studentId}</td>
                              <td className="px-6 py-4 text-xs text-text-secondary">{result.email}</td>
                              <td className="px-6 py-4 text-text-secondary">{result.examTitle}</td>
                              <td className="px-6 py-4 text-text-muted text-xs">{result.submittedAt}</td>
                              <td className="px-6 py-4 font-semibold text-text-primary">{result.score}%</td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${result.status === 'Passed' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                                  {result.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] border border-border bg-surface p-6">
                <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Live Filter</p>
                <input type="text" placeholder="Search courses, exams, or results..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="mt-4 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text outline-none" />
                <p className="mt-3 text-xs text-text-secondary">Search across course titles, exam names, and course codes.</p>
              </div>

              <div className="rounded-[2rem] border border-border bg-surface p-6">
                <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Quick Stats</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl bg-surface-soft p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Courses</p>
                    <p className="mt-3 text-heading-3 font-heading text-text-primary">{courses.length}</p>
                  </div>
                  <div className="rounded-3xl bg-surface-soft p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Exams</p>
                    <p className="mt-3 text-heading-3 font-heading text-text-primary">{exams.length}</p>
                  </div>
                  <div className="rounded-3xl bg-surface-soft p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Submissions</p>
                    <p className="mt-3 text-heading-3 font-heading text-text-primary">{results.length}</p>
                  </div>
                  <div className="rounded-3xl bg-surface-soft p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-text-muted">Selected Bank</p>
                    <p className="mt-3 text-heading-3 font-heading text-text-primary">{selectedBankCourse?.title || 'None'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isNewCourseModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="w-full max-w-2xl rounded-[2rem] border border-border bg-surface p-8 shadow-2xl space-y-6 my-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <h3 className="text-heading-3 font-heading text-text-primary">Create New Course (Import CSV Bank)</h3>
                    <p className="text-xs text-text-muted mt-1">Upload faculty-provided CSV containing exactly 100 questions for this course.</p>
                  </div>
                  <button onClick={() => setIsNewCourseModalOpen(false)} className="text-text-muted hover:text-text">✕</button>
                </div>

                {csvErrors.length > 0 && (
                  <div className="rounded-2xl border border-danger/40 bg-danger/10 p-5 space-y-2 text-xs text-danger">
                    <div className="font-bold flex items-center gap-2">⚠️ CSV Validation Error(s):</div>
                    <ul className="list-disc pl-5 space-y-1 max-h-40 overflow-y-auto font-mono">
                      {csvErrors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <form onSubmit={handleCreateCourseWithCSV} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <label className="block space-y-1 text-xs font-semibold text-text-primary">
                      <span>Course Title *</span>
                      <input required type="text" placeholder="e.g. Christian Doctrine" value={newCourseTitle} onChange={(e) => setNewCourseTitle(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text outline-none focus:border-secondary" />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-text-primary">
                      <span>Lecturer Name *</span>
                      <input required type="text" placeholder="e.g. Dr. Emmanuel Vance" value={newCourseLecturer} onChange={(e) => setNewCourseLecturer(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text outline-none focus:border-secondary" />
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs font-semibold text-text-primary">
                    <span>Course Code (Optional but recommended)</span>
                    <input type="text" placeholder="e.g. THEO-101" value={newCourseCode} onChange={(e) => setNewCourseCode(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text outline-none focus:border-secondary" />
                  </label>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-primary">CSV File Upload (100 Questions) *</span>
                      <button type="button" onClick={handleDownloadSampleCSV} className="text-xs font-semibold text-secondary hover:underline">⬇️ Download Sample 100-Q CSV</button>
                    </div>
                    <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border-muted bg-surface-alt p-6 text-center transition hover:border-secondary cursor-pointer">
                      <span className="text-3xl">📊</span>
                      <p className="mt-2 font-semibold text-xs text-text-primary">{selectedCSVFile ? selectedCSVFile.name : 'Click or drop 100-question CSV file here'}</p>
                      <p className="mt-1 text-[11px] text-text-muted">Headers: [Question, Answer A, Answer B, Answer C, Answer D, Correct Answer] (or Option A, B, C, D)</p>
                      <input type="file" accept=".csv" onChange={handleCSVFileChange} className="hidden" />
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                    <button type="button" onClick={() => setIsNewCourseModalOpen(false)} className="rounded-2xl border border-border px-5 py-2.5 text-sm font-medium text-text-secondary hover:bg-surface-alt">Cancel</button>
                    <button type="submit" disabled={isCreatingCourse} className="rounded-2xl bg-secondary px-7 py-2.5 text-sm font-semibold text-white hover:bg-secondary-muted disabled:opacity-50">{isCreatingCourse ? 'Importing CSV...' : 'Validate & Save Course Bank →'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isExamModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="w-full max-w-3xl rounded-[2rem] border border-border bg-surface p-8 shadow-2xl space-y-6 my-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <h3 className="text-heading-3 font-heading text-text-primary">Configure Multi-Course CBT Exam</h3>
                    <p className="text-xs text-text-muted mt-1">Questions will be automatically distributed evenly across selected courses ($T ÷ N$).</p>
                  </div>
                  <button onClick={() => setIsExamModalOpen(false)} className="text-text-muted hover:text-text">✕</button>
                </div>

                <form onSubmit={handleSaveMultiCourseExam} className="space-y-6">
                  <label className="block space-y-1 text-xs font-semibold text-text-primary">
                    <span>Exam Title *</span>
                    <input required type="text" placeholder="e.g. Comprehensive Ministry Leadership CBT" value={newExamTitle} onChange={(e) => setNewExamTitle(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text outline-none" />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-text-primary">
                    <span>Description (Optional)</span>
                    <input type="text" placeholder="Instructions or exam summary..." value={newExamDescription} onChange={(e) => setNewExamDescription(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-text outline-none" />
                  </label>

                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-text-primary">Select Included Courses (N = {selectedCourseTitles.length})</span>
                    <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto p-3 rounded-2xl bg-surface-soft border border-border-muted">
                      {courses.map((course) => {
                        const isChecked = selectedCourseTitles.includes(course.title);
                        return (
                          <label key={course.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-surface text-xs font-medium cursor-pointer hover:bg-surface-alt">
                            <input type="checkbox" checked={isChecked} onChange={() => handleToggleExamCourse(course.title)} className="h-4 w-4 rounded accent-secondary" />
                            <span className="truncate">{course.title}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-secondary">
                      <span>Automatic Distribution Formula:</span>
                      <span>Questions Per Course = {newExamTargetTotal} ÷ {selectedCourseTitles.length || 1}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                      {Object.entries(examDistributionPreview).map(([cTitle, count]) => (
                        <div key={cTitle} className="rounded-xl bg-surface p-2.5 border border-border text-center">
                          <p className="text-[11px] text-text-muted truncate">{cTitle}</p>
                          <p className="text-sm font-heading font-bold text-text-primary">{count} Qs</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <label className="block space-y-1 text-xs font-semibold text-text-primary">
                      <span>Exam Duration (Minutes)</span>
                      <input type="number" value={newExamDuration} onChange={(e) => setNewExamDuration(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm" />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-text-primary">
                      <span>Total Exam Questions (T)</span>
                      <input type="number" value={newExamTargetTotal} onChange={(e) => setNewExamTargetTotal(Number(e.target.value))} className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-bold text-secondary" />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-text-primary">
                      <span>Passing Score (%)</span>
                      <input type="number" value={newExamPassScore} onChange={(e) => setNewExamPassScore(Number(e.target.value))} className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-bold text-success" />
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                    <button type="button" onClick={() => setIsExamModalOpen(false)} className="rounded-2xl border border-border px-5 py-2.5 text-sm font-medium text-text-secondary">Cancel</button>
                    <button type="submit" className="rounded-2xl bg-primary px-7 py-2.5 text-sm font-semibold text-white">Save Configured Exam ✓</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {editingCourse && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-lg rounded-[2rem] border border-border bg-surface p-8 shadow-2xl space-y-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <h3 className="text-heading-4 font-heading text-text-primary">Edit Course Information</h3>
                  <button onClick={() => setEditingCourse(null)} className="text-text-muted hover:text-text">✕</button>
                </div>
                <form onSubmit={handleSaveTitleAndNumber} className="space-y-4">
                  <label className="block space-y-1 text-sm font-medium text-text-primary">
                    <span>Course Code</span>
                    <input required type="text" value={editCourseNumber} onChange={(e) => setEditCourseNumber(e.target.value)} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text" />
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-text-primary">
                    <span>Course Title</span>
                    <input required type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text" />
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-text-primary">
                    <span>Lecturer Name</span>
                    <input required type="text" value={editLecturerName} onChange={(e) => setEditLecturerName(e.target.value)} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text" />
                  </label>
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                    <button type="button" onClick={() => setEditingCourse(null)} className="rounded-2xl border border-border px-5 py-2.5 text-sm font-medium text-text-secondary">Cancel</button>
                    <button type="submit" className="rounded-2xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground">Save Changes</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {editingQuestion && selectedBankCourse && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="w-full max-w-2xl rounded-[2rem] border border-border bg-surface p-8 shadow-2xl space-y-6 my-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <h3 className="text-heading-4 font-heading text-text-primary">Edit Question</h3>
                  <button onClick={() => setEditingQuestion(null)} className="text-text-muted hover:text-text">✕</button>
                </div>
                <form onSubmit={handleSaveEditedQuestion} className="space-y-4">
                  <label className="block space-y-1 text-sm font-medium text-text-primary">
                    <span>Question Statement</span>
                    <textarea rows={3} value={editingQuestion.question} onChange={(e) => setEditingQuestion({ ...editingQuestion, question: e.target.value })} className="w-full rounded-2xl border border-border bg-background p-4 text-sm text-text outline-none focus:border-secondary" />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    {editingQuestion.options.map((opt, optIdx) => (
                      <label key={optIdx} className="block space-y-1 text-xs font-medium text-text-primary">
                        <span>Option {String.fromCharCode(65 + optIdx)}</span>
                        <input type="text" value={opt} onChange={(e) => {
                          const newOpts = [...editingQuestion.options];
                          newOpts[optIdx] = e.target.value;
                          setEditingQuestion({ ...editingQuestion, options: newOpts });
                        }} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs text-text outline-none" />
                      </label>
                    ))}
                  </div>
                  <label className="block space-y-1 text-xs font-medium text-text-primary">
                    <span>Correct Answer Key</span>
                    <select value={editingQuestion.correctAnswer} onChange={(e) => setEditingQuestion({ ...editingQuestion, correctAnswer: Number(e.target.value) })} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-text">
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </label>
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                    <button type="button" onClick={() => setEditingQuestion(null)} className="rounded-2xl border border-border px-5 py-2.5 text-sm font-medium text-text-secondary">Cancel</button>
                    <button type="submit" className="rounded-2xl bg-secondary px-6 py-2.5 text-sm font-semibold text-white">Save Changes</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isNewQuestionModalOpen && selectedBankCourse && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/60 backdrop-blur-xs p-4 overflow-y-auto">
              <div className="w-full max-w-xl rounded-[2rem] border border-border bg-surface p-8 shadow-2xl space-y-6 my-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <h3 className="text-heading-4 font-heading text-text-primary">Add Question to Bank</h3>
                  <button onClick={() => setIsNewQuestionModalOpen(false)} className="text-text-muted hover:text-text">✕</button>
                </div>
                <form onSubmit={handleCreateManualQuestion} className="space-y-4">
                  <label className="block space-y-1 text-sm font-medium text-text-primary">
                    <span>Question Statement</span>
                    <textarea required rows={3} placeholder="Enter custom question statement..." value={newQText} onChange={(e) => setNewQText(e.target.value)} className="w-full rounded-2xl border border-border bg-background p-4 text-sm text-text outline-none focus:border-secondary" />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <input required type="text" placeholder="Option A" value={newQOptA} onChange={(e) => setNewQOptA(e.target.value)} className="rounded-xl border border-border bg-background px-3 py-2 text-xs" />
                    <input required type="text" placeholder="Option B" value={newQOptB} onChange={(e) => setNewQOptB(e.target.value)} className="rounded-xl border border-border bg-background px-3 py-2 text-xs" />
                    <input type="text" placeholder="Option C" value={newQOptC} onChange={(e) => setNewQOptC(e.target.value)} className="rounded-xl border border-border bg-background px-3 py-2 text-xs" />
                    <input type="text" placeholder="Option D" value={newQOptD} onChange={(e) => setNewQOptD(e.target.value)} className="rounded-xl border border-border bg-background px-3 py-2 text-xs" />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label className="flex-1 block space-y-1 text-xs font-medium text-text-primary">
                      <span>Correct Answer</span>
                      <select value={newQKey} onChange={(e) => setNewQKey(Number(e.target.value))} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-text">
                        <option value={0}>Option A</option>
                        <option value={1}>Option B</option>
                        <option value={2}>Option C</option>
                        <option value={3}>Option D</option>
                      </select>
                    </label>
                    <label className="flex-1 block space-y-1 text-xs font-medium text-text-primary">
                      <span>Difficulty</span>
                      <select value={newQDifficulty} onChange={(e) => setNewQDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-text">
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                      </select>
                    </label>
                  </div>
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                    <button type="button" onClick={() => setIsNewQuestionModalOpen(false)} className="rounded-2xl border border-border px-5 py-2.5 text-sm font-medium text-text-secondary">Cancel</button>
                    <button type="submit" className="rounded-2xl bg-secondary px-6 py-2.5 text-sm font-semibold text-white">Add Question ✓</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {deletingCourse && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay/50 backdrop-blur-xs p-4">
              <div className="w-full max-w-md rounded-[2rem] border border-danger/30 bg-surface p-8 shadow-2xl space-y-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-3xl">🗑️</div>
                <div className="space-y-2">
                  <h3 className="text-heading-3 font-heading text-text-primary">Delete Course?</h3>
                  <p className="text-body-sm text-text-secondary">Are you sure you want to delete <strong>{deletingCourse.title}</strong>? This removes the course and its question bank.</p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button onClick={() => setDeletingCourse(null)} className="rounded-2xl border border-border px-5 py-2.5 text-sm font-medium text-text-secondary">Cancel</button>
                  <button onClick={handleConfirmDelete} className="rounded-2xl bg-danger px-6 py-2.5 text-sm font-semibold text-white">Yes, Delete</button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
