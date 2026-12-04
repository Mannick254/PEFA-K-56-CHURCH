
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import styles from '../../styles/academy/TPortal.module.css';
import { teacherApi } from '../../services/teacherApi';
import TeacherClassesTab from '../../components/academy/teacher/TeacherClassesTab';
import TeacherAttendanceTab from '../../components/academy/teacher/TeacherAttendanceTab';
import TeacherGradesTab from '../../components/academy/teacher/TeacherGradesTab';
import TeacherLessonsTab from '../../components/academy/teacher/TeacherLessonsTab';
import { LayoutDashboard, Users, CalendarCheck, GraduationCap, BookOpen, LogOut, Eye, EyeOff } from 'lucide-react';

const INITIAL_GRADE_FORM = {
  studentId: '',
  subject: '',
  term: 'Term 1',
  score: '',
  maxScore: '100',
  remarks: '',
};

const DEFAULT_GRADE_CLASSES = [
  'Playgroup',
  'PP1 / PP2 (Preschool)',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
].map((name) => ({ id: name, name }));

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('academyUser') || 'null');
  } catch {
    return null;
  }
};

const normalizeClasses = (rawList = []) => {
  const seen = new Set();
  const out = [];
  for (const item of rawList) {
    if (!item) continue;
    const name = String(
      typeof item === 'string'
        ? item
        : item.name ?? item.class_name ?? item.title ?? ''
    ).trim();
    const id = String(typeof item === 'string' ? item : item.id ?? name).trim();
    const key = (name || id).toLowerCase();
    if (!id || !name || seen.has(key)) continue;
    seen.add(key);
    out.push({ id, name });
  }
  return out;
};

const TeacherPortal = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(readStoredUser);
  const [activeTab, setActiveTab] = useState('classes');
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('ALL');
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [attendanceDate, setAttendanceDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [gradeForm, setGradeForm] = useState(() => ({
    ...INITIAL_GRADE_FORM,
    subject: readStoredUser()?.subjectSpecialty || '',
  }));
  const [recentGrades, setRecentGrades] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [greeting, setGreeting] = useState('');
  const [isKpiVisible, setKpiVisible] = useState(true);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    navigate('/academy/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);


  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Good morning');
    } else if (hour < 18) {
      setGreeting('Good afternoon');
    } else {
      setGreeting('Good evening');
    }
    
    const storedToken = localStorage.getItem('academyToken');
    const storedUser = readStoredUser();

    if (!storedToken || !storedUser) {
      navigate('/academy/login', { replace: true });
      return;
    }

    if (
      storedUser.role &&
      storedUser.role !== 'teacher' &&
      storedUser.role !== 'admin'
    ) {
      setError('Access restricted to teacher accounts.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [profileData, classesData, gradesData] = await Promise.all([
          teacherApi.getProfile(handleLogout).catch(() => null),
          teacherApi.getClasses(handleLogout).catch(() => ({ classes: [] })),
          teacherApi
            .getRecentGrades(handleLogout)
            .catch(() => ({ grades: [] })),
        ]);

        if (cancelled) return;

        if (profileData?.user) {
          setUser(profileData.user);
          localStorage.setItem('academyUser', JSON.stringify(profileData.user));
          if (profileData.user.subjectSpecialty) {
            setGradeForm((prev) => ({
              ...prev,
              subject: prev.subject || profileData.user.subjectSpecialty,
            }));
          }
        }

        let classList = normalizeClasses(
          Array.isArray(classesData) ? classesData : classesData?.classes || []
        );

        if (classList.length === 0) {
          const { data: studentClassRows } = await supabase
            .from('academy_users')
            .select('class_name')
            .eq('role', 'student')
            .not('class_name', 'is', null);

          classList = normalizeClasses(
            (studentClassRows || []).map((r) => r.class_name)
          );
        }

        if (classList.length === 0) {
          classList = DEFAULT_GRADE_CLASSES;
        }

        const withAllOption = [
          { id: 'ALL', name: 'All Students' },
          ...classList.filter((c) => String(c.id).toUpperCase() !== 'ALL'),
        ];

        if (cancelled) return;
        setClasses(withAllOption);
        setSelectedClassId((prev) => prev || 'ALL');

        const gradeList = Array.isArray(gradesData)
          ? gradesData
          : gradesData?.grades || [];
        setRecentGrades(gradeList);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate, handleLogout]);

  useEffect(() => {
    if (!selectedClassId) return;

    const isAllStudents = String(selectedClassId) === 'ALL';
    const classObj = classes.find(
      (c) => String(c.id) === String(selectedClassId)
    );
    const classNameFilter = classObj?.name || selectedClassId;

    let cancelled = false;
    (async () => {
      try {
        const [rosterData, lessonsData] = await Promise.all([
          isAllStudents
            ? Promise.resolve({ students: [] })
            : teacherApi
                .getClassStudents(selectedClassId, attendanceDate, handleLogout)
                .catch(() => ({ students: [] })),
          isAllStudents
            ? Promise.resolve({ lessons: [] })
            : teacherApi
                .getLessons(selectedClassId, handleLogout)
                .catch(() => ({ lessons: [] })),
        ]);
        if (cancelled) return;

        let roster = Array.isArray(rosterData)
          ? rosterData
          : rosterData?.students || [];

        if (roster.length === 0) {
          let studentQuery = supabase
            .from('academy_users')
            .select('id, full_name, admission_no, class_name, guardian_phone, is_active')
            .eq('role', 'student')
            .order('full_name', { ascending: true });

          if (!isAllStudents) {
            studentQuery = studentQuery.eq('class_name', classNameFilter);
          }

          const { data: dbStudents } = await studentQuery;
          roster = dbStudents || [];
        }

        if (cancelled) return;
        setStudents(roster);

        const nextMap = {};
        roster.forEach((st) => {
          nextMap[st.id] = st.status || 'present';
        });
        setAttendanceMap(nextMap);

        setGradeForm((prev) => ({
          ...prev,
          studentId:
            prev.studentId &&
            roster.some((s) => String(s.id) === String(prev.studentId))
              ? prev.studentId
              : roster[0]
              ? String(roster[0].id)
              : '',
        }));

        const lessonList = Array.isArray(lessonsData)
          ? lessonsData
          : lessonsData?.lessons || [];
        setLessons(lessonList);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedClassId, attendanceDate, classes, handleLogout]);

  const presentRate = useMemo(() => {
    if (students.length === 0) return null;
    const presentCount = students.filter(
      (st) => (attendanceMap[st.id] || 'present') === 'present'
    ).length;
    return Math.round((presentCount / students.length) * 100);
  }, [students, attendanceMap]);

  const selectedClassName = useMemo(() => {
    const found = classes.find((c) => String(c.id) === String(selectedClassId));
    return found?.name || selectedClassId || 'All Students';
  }, [classes, selectedClassId]);

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAllAttendance = (status) => {
    const nextMap = {};
    students.forEach((st) => {
      nextMap[st.id] = status;
    });
    setAttendanceMap(nextMap);
  };

  const handleSaveAttendance = async (e) => {
    e?.preventDefault?.();
    setError('');
    setStatusMessage('');
    setSaving(true);

    try {
      const records = students.map((st) => ({
        studentId: st.id,
        status: attendanceMap[st.id] || 'present',
      }));

      await teacherApi.saveAttendance(
        selectedClassId,
        {
          date: attendanceDate,
          records,
        },
        handleLogout
      );

      setStatusMessage(
        `Attendance saved for ${selectedClassName} on ${attendanceDate}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleGradeChange = (e) => {
    const { name, value } = e.target;
    setGradeForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setSaving(true);

    try {
      const payload = {
        classId: selectedClassId === 'ALL' ? null : selectedClassId || null,
        studentId: gradeForm.studentId,
        subject: gradeForm.subject.trim() || user?.subjectSpecialty || 'General',
        term: gradeForm.term,
        score: Number(gradeForm.score),
        maxScore: Number(gradeForm.maxScore) || 100,
        remarks: gradeForm.remarks.trim(),
      };

      const created = await teacherApi.createGrade(payload, handleLogout);

      const studentObj = students.find(
        (s) => String(s.id) === String(gradeForm.studentId)
      );
      const newEntry = created?.grade || {
        id: created?.id || Date.now(),
        studentName:
          studentObj?.fullName ||
          studentObj?.full_name ||
          studentObj?.name ||
          'Student',
        admissionNo: studentObj?.admissionNo || studentObj?.admission_no || '',
        ...payload,
      };

      setRecentGrades((prev) => [newEntry, ...prev]);
      setGradeForm((prev) => ({
        ...prev,
        score: '',
        remarks: '',
      }));
      setStatusMessage('Grade recorded successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLesson = async (payload) => {
    if (!selectedClassId || selectedClassId === 'ALL') {
      setError('Select a specific class before publishing a lesson.');
      return false;
    }
    setError('');
    setStatusMessage('');
    setSaving(true);

    try {
      const created = await teacherApi.createLesson(
        selectedClassId,
        payload,
        handleLogout
      );
      const newLesson = created?.lesson || {
        id: created?.id || Date.now(),
        classId: selectedClassId,
        ...payload,
      };
      setLessons((prev) => [newLesson, ...prev]);
      setStatusMessage('Lesson / assignment published.');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const navItems = useMemo(() => [
    { id: 'classes', label: `Classes`, icon: Users },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'grades', label: 'Grades', icon: GraduationCap },
    { id: 'lessons', label: `Lessons`, icon: BookOpen },
  ], []);


  if (loading) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.container}>
          <div className={styles.card}>Loading teacher portal...</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className={styles.teacherPortal}>
        <div className={styles.desktopSidebar}>
            <div className={styles.sidebarHeader}>
                <LayoutDashboard size={24} />
                <h2>Teacher Portal</h2>
            </div>
            <nav className={styles.sidebarNav}>
                {navItems.map(item => (
                    <button
                    key={item.id}
                    type="button"
                    className={`${styles.navButton} ${activeTab === item.id ? styles.active : ''}`}
                    onClick={() => setActiveTab(item.id)}
                    >
                    <item.icon size={18} />
                    <span>{item.label}</span>
                    </button>
                ))}
            </nav>
            <div className={styles.sidebarFooter}>
                <button
                    type="button"
                    className={styles.signOutBtn}
                    onClick={handleLogout}
                >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>

      <div className={styles.mainContentWrapper}>
        <main className={styles.mainContent}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.greeting}>{greeting}, {user?.fullName || user?.name || 'Faculty Member'}!</h1>
                    <p className={styles.subtitle}>
                        Welcome to your dashboard. Here's a summary of your activities.
                    </p>
                </div>
                <Link to="/academy" className={styles.backLink}>
                &larr; Academy Home
                </Link>
            </header>

            {error && (
            <div className={styles.alertError} role="alert">
                {error}
            </div>
            )}
            {statusMessage && (
            <div className={styles.alertSuccess} role="status">
                {statusMessage}
            </div>
            )}

            <div className={styles.kpiHeader}>
              <button type="button" onClick={() => setKpiVisible(!isKpiVisible)} className={styles.kpiToggleBtn}>
                {isKpiVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                <span>{isKpiVisible ? 'Hide' : 'Show'} Summary</span>
              </button>
            </div>

            <section className={`${styles.kpiGrid} ${!isKpiVisible ? styles.hidden : ''}`}>
                <div className={`${styles.kpiCard} ${styles.view}`}>
                    <span className={styles.kpiLabel}>Active View</span>
                    <strong className={`${styles.kpiValue} ${styles.kpiValueAccent}`}>
                    {selectedClassName}
                    </strong>
                    <span className={styles.kpiMeta}>
                    {Math.max(0, classes.length - 1)} classes
                    </span>
                </div>

                <div className={`${styles.kpiCard} ${styles.roster}`}>
                    <span className={styles.kpiLabel}>Student Roster</span>
                    <strong className={styles.kpiValue}>{students.length}</strong>
                    <span className={styles.kpiMeta}>
                    {selectedClassId === 'ALL'
                        ? 'All'
                        : `In ${selectedClassName}`}
                    </span>
                </div>

                <div className={`${styles.kpiCard} ${styles.attendance}`}>
                    <span className={styles.kpiLabel}>Attendance</span>
                    <strong className={styles.kpiValue}>
                    {presentRate !== null ? `${presentRate}%` : '—'}
                    </strong>
                    <span className={styles.kpiMeta}>Present Rate</span>
                </div>

                <div className={`${styles.kpiCard} ${styles.grades}`}>
                    <span className={styles.kpiLabel}>Submissions</span>
                    <strong className={styles.kpiValue}>{recentGrades.length}</strong>
                    <span className={styles.kpiMeta}>Recent Grades</span>
                </div>
            </section>

            <div className={styles.workspace}>
            {activeTab === 'classes' && (
                <TeacherClassesTab
                classes={classes}
                selectedClassId={selectedClassId}
                onSelectClass={setSelectedClassId}
                students={students}
                defaultSubject={user?.subjectSpecialty}
                onJumpToTab={setActiveTab}
                />
            )}

            {activeTab === 'attendance' && (
                <TeacherAttendanceTab
                classes={classes}
                selectedClassId={selectedClassId}
                onSelectClass={setSelectedClassId}
                attendanceDate={attendanceDate}
                onDateChange={setAttendanceDate}
                students={students}
                attendanceMap={attendanceMap}
                onStatusChange={handleAttendanceChange}
                onMarkAll={handleMarkAllAttendance}
                onSubmit={handleSaveAttendance}
                saving={saving}
                />
            )}

            {activeTab === 'grades' && (
                <TeacherGradesTab
                students={students}
                gradeForm={gradeForm}
                defaultSubject={user?.subjectSpecialty}
                onChange={handleGradeChange}
                onSubmit={handleGradeSubmit}
                saving={saving}
                recentGrades={recentGrades}
                />
            )}

            {activeTab === 'lessons' && (
                <TeacherLessonsTab
                classes={classes}
                selectedClassId={selectedClassId}
                onSelectClass={setSelectedClassId}
                lessons={lessons}
                onCreateLesson={handleCreateLesson}
                saving={saving}
                />
            )}
            </div>
        </main>
      </div>
      <nav className={styles.mobileNav}>
        {navItems.map(item => (
            <button
                key={item.id}
                type="button"
                className={`${styles.mobileNavButton} ${activeTab === item.id ? styles.active : ''}`}
                onClick={() => setActiveTab(item.id)}
            >
                <item.icon size={22} />
                <span className={styles.mobileNavLabel}>{item.label}</span>
            </button>
        ))}
       </nav>
    </div>
  );
};

export default TeacherPortal;
