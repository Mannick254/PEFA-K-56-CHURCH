import { supabase } from '../supabaseClient';

const DEFAULT_CLASSES = [
  'Playgroup',
  'PP1 / PP2 (Preschool)',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
].map((name) => ({ id: name, name }));

const GRADES_STORAGE_KEY = 'academyTeacherGradesCache';
const LESSONS_STORAGE_KEY = 'academyTeacherLessonsCache';

const readJsonStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJsonStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

const getStoredUser = () => readJsonStorage('academyUser', null);

const ensureAuthenticated = async (onUnauthorized) => {
  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;
  if (error || !session?.user) {
    const fallbackToken = localStorage.getItem('academyToken');
    if (!fallbackToken) {
      onUnauthorized?.();
      throw new Error('Session expired. Please sign in again.');
    }
  }
  return session?.user || null;
};

export const teacherApi = {
  getProfile: async (onUnauthorized) => {
    const authUser = await ensureAuthenticated(onUnauthorized);
    const stored = getStoredUser();

    if (authUser?.id) {
      const { data: profile, error } = await supabase
        .from('academy_users')
        .select('id, role, full_name, email, staff_id, subject_specialty, is_active')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!error && profile) {
        return {
          user: {
            ...(stored || {}),
            id: profile.id,
            role: profile.role || stored?.role || 'teacher',
            fullName: profile.full_name || stored?.fullName || '',
            email: profile.email || stored?.email || authUser.email || '',
            staffId: profile.staff_id ?? stored?.staffId ?? null,
            subjectSpecialty:
              profile.subject_specialty ?? stored?.subjectSpecialty ?? null,
          },
        };
      }
    }

    return { user: stored };
  },

  getClasses: async (onUnauthorized) => {
    await ensureAuthenticated(onUnauthorized);

    const { data: studentRows, error } = await supabase
      .from('academy_users')
      .select('class_name')
      .eq('role', 'student')
      .not('class_name', 'is', null);

    if (error) {
      return { classes: DEFAULT_CLASSES };
    }

    const seen = new Set();
    const classes = [];
    for (const row of studentRows || []) {
      const name = String(row.class_name || '').trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      classes.push({ id: name, name });
    }

    return { classes: classes.length > 0 ? classes : DEFAULT_CLASSES };
  },

  getClassStudents: async (classId, date, onUnauthorized) => {
    await ensureAuthenticated(onUnauthorized);

    let query = supabase
      .from('academy_users')
      .select('id, full_name, admission_no, class_name, guardian_phone, is_active')
      .eq('role', 'student')
      .order('full_name', { ascending: true });

    if (classId && String(classId).toUpperCase() !== 'ALL') {
      query = query.eq('class_name', String(classId));
    }

    const { data: rosterRows, error: rosterErr } = await query;
    if (rosterErr) {
      throw new Error(rosterErr.message || 'Unable to load students.');
    }

    const students = rosterRows || [];
    const attendanceByStudent = {};

    if (date && students.length > 0) {
      const studentIds = students.map((s) => s.id);
      const { data: attRows } = await supabase
        .from('student_attendance')
        .select('student_id, status')
        .eq('attendance_date', date)
        .in('student_id', studentIds);

      for (const rec of attRows || []) {
        attendanceByStudent[rec.student_id] = rec.status;
      }
    }

    return {
      students: students.map((st) => ({
        ...st,
        status: attendanceByStudent[st.id] || 'present',
      })),
    };
  },

  saveAttendance: async (classId, payload, onUnauthorized) => {
    const authUser = await ensureAuthenticated(onUnauthorized);

    if (!classId || String(classId).toUpperCase() === 'ALL') {
      throw new Error('Please select a specific class before saving attendance.');
    }

    const className = String(classId);
    const rows = (payload?.records || []).map((rec) => ({
      student_id: rec.studentId,
      class_name: rec.className || rec.class_name || className,
      attendance_date: payload?.date,
      status: rec.status || 'present',
      recorded_by: authUser?.id ?? null,
      updated_at: new Date().toISOString(),
    }));

    const { data, error } = await supabase
      .from('student_attendance')
      .upsert(rows, { onConflict: 'student_id,attendance_date' })
      .select();

    if (error) {
      throw new Error(error.message || 'Unable to save attendance.');
    }

    return { ok: true, records: data ?? rows };
  },

  getRecentGrades: async (onUnauthorized) => {
    await ensureAuthenticated(onUnauthorized);
    return { grades: readJsonStorage(GRADES_STORAGE_KEY, []) };
  },

  createGrade: async (payload, onUnauthorized) => {
    await ensureAuthenticated(onUnauthorized);
    const entry = {
      id: Date.now(),
      ...payload,
      createdAt: new Date().toISOString(),
    };
    const existing = readJsonStorage(GRADES_STORAGE_KEY, []);
    writeJsonStorage(GRADES_STORAGE_KEY, [entry, ...existing]);
    return { id: entry.id, grade: entry };
  },

  getLessons: async (classId, onUnauthorized) => {
    await ensureAuthenticated(onUnauthorized);
    const classKey = String(classId || 'default');
    const allLessons = readJsonStorage(LESSONS_STORAGE_KEY, {});
    return {
      lessons: Array.isArray(allLessons[classKey]) ? allLessons[classKey] : [],
    };
  },

  createLesson: async (classId, payload, onUnauthorized) => {
    await ensureAuthenticated(onUnauthorized);
    const classKey = String(classId || 'default');
    const allLessons = readJsonStorage(LESSONS_STORAGE_KEY, {});
    const existing = Array.isArray(allLessons[classKey])
      ? allLessons[classKey]
      : [];

    const newLesson = {
      id: Date.now(),
      classId: classKey,
      ...payload,
      createdAt: new Date().toISOString(),
    };

    writeJsonStorage(LESSONS_STORAGE_KEY, {
      ...allLessons,
      [classKey]: [newLesson, ...existing],
    });

    return { id: newLesson.id, lesson: newLesson };
  },
};