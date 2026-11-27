import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const INITIAL_GRADE_FORM = {
  studentId: '',
  subject: '',
  term: 'Term 1',
  score: '',
  maxScore: '100',
  remarks: '',
};

const TeacherPortal = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('academyUser') || 'null');
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('classes'); // 'classes' | 'attendance' | 'grades'
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [attendanceDate, setAttendanceDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );

  const [gradeForm, setGradeForm] = useState(INITIAL_GRADE_FORM);
  const [recentGrades, setRecentGrades] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const token = localStorage.getItem('academyToken');

  const handleLogout = useCallback(() => {
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    navigate('/academy/login', { replace: true });
  }, [navigate]);

  const authFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });

      if (res.status === 401) {
        handleLogout();
        throw new Error('Session expired. Please sign in again.');
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Request failed.');
      }
      return data;
    },
    [token, handleLogout]
  );

  useEffect(() => {
    if (!token || !user) {
      navigate('/academy/login', { replace: true });
      return;
    }

    if (user.role && user.role !== 'teacher' && user.role !== 'admin') {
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
          authFetch('/api/academy/teacher/profile').catch(() => null),
          authFetch('/api/academy/teacher/classes').catch(() => ({ classes: [] })),
          authFetch('/api/academy/teacher/grades/recent').catch(() => ({ grades: [] })),
        ]);

        if (cancelled) return;

        if (profileData?.user) {
          setUser(profileData.user);
          localStorage.setItem('academyUser', JSON.stringify(profileData.user));
        }

        const classList = Array.isArray(classesData)
          ? classesData
          : classesData.classes || [];
        setClasses(classList);
        if (classList.length > 0) {
          setSelectedClassId(String(classList[0].id));
        }

        const gradeList = Array.isArray(gradesData)
          ? gradesData
          : gradesData.grades || [];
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
  }, [token, navigate, authFetch]);

  useEffect(() => {
    if (!selectedClassId || !token) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await authFetch(
          `/api/academy/teacher/classes/${selectedClassId}/students?date=${encodeURIComponent(
            attendanceDate
          )}`
        );
        if (cancelled) return;

        const roster = Array.isArray(data) ? data : data.students || [];
        setStudents(roster);

        const nextMap = {};
        roster.forEach((st) => {
          nextMap[st.id] = st.status || 'present';
        });
        setAttendanceMap(nextMap);

        if (!gradeForm.studentId && roster.length > 0) {
          setGradeForm((prev) => ({ ...prev, studentId: String(roster[0].id) }));
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedClassId, attendanceDate, token, authFetch]);

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setSaving(true);

    try {
      const records = students.map((st) => ({
        studentId: st.id,
        status: attendanceMap[st.id] || 'present',
      }));

      await authFetch(`/api/academy/teacher/classes/${selectedClassId}/attendance`, {
        method: 'POST',
        body: JSON.stringify({
          date: attendanceDate,
          records,
        }),
      });

      setStatusMessage(`Attendance saved for ${attendanceDate}.`);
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
        classId: selectedClassId || null,
        studentId: gradeForm.studentId,
        subject: gradeForm.subject.trim() || user?.subjectSpecialty || 'General',
        term: gradeForm.term,
        score: Number(gradeForm.score),
        maxScore: Number(gradeForm.maxScore) || 100,
        remarks: gradeForm.remarks.trim(),
      };

      const created = await authFetch('/api/academy/teacher/grades', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const studentObj = students.find((s) => String(s.id) === String(gradeForm.studentId));
      const newEntry = created.grade || {
        id: created.id || Date.now(),
        studentName: studentObj?.fullName || studentObj?.name || 'Student',
        admissionNo: studentObj?.admissionNo || '',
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

  if (loading) {
    return (
      <div className="academy-portal-wrapper">
        <div className="academy-card">Loading teacher portal...</div>
      </div>
    );
  }

  return (
    <div className="academy-portal-wrapper">
      <header className="academy-portal-header">
        <div>
          <Link to="/academy" className="back-link">
            &larr; Academy Home
          </Link>
          <h1>Teacher Portal</h1>
          <p className="portal-subtitle">
            {user?.fullName || user?.name || 'Faculty Member'}
            {user?.staffId ? ` · Staff ID: ${user.staffId}` : ''}
            {user?.subjectSpecialty ? ` · ${user.subjectSpecialty}` : ''}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          Sign Out
        </button>
      </header>

      {error && <div className="auth-alert error">{error}</div>}
      {statusMessage && <div className="auth-alert success">{statusMessage}</div>}

      <nav className="portal-tabs" aria-label="Teacher Portal Sections">
        <button
          type="button"
          className={activeTab === 'classes' ? 'active' : ''}
          onClick={() => setActiveTab('classes')}
        >
          Classes &amp; Roster ({classes.length})
        </button>
        <button
          type="button"
          className={activeTab === 'attendance' ? 'active' : ''}
          onClick={() => setActiveTab('attendance')}
        >
          Attendance
        </button>
        <button
          type="button"
          className={activeTab === 'grades' ? 'active' : ''}
          onClick={() => setActiveTab('grades')}
        >
          Grades &amp; Assessments
        </button>
      </nav>

      {activeTab === 'classes' && (
        <section className="academy-card">
          <div className="section-toolbar">
            <h2>Assigned Classes</h2>
            {classes.length > 0 && (
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                aria-label="Select class"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} {cls.subject ? `(${cls.subject})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          {classes.length === 0 ? (
            <p className="empty-state">No classes assigned yet.</p>
          ) : (
            <div className="class-grid">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className={`class-tile ${
                    String(cls.id) === String(selectedClassId) ? 'selected' : ''
                  }`}
                  onClick={() => setSelectedClassId(String(cls.id))}
                >
                  <h3>{cls.name}</h3>
                  <p>{cls.subject || user?.subjectSpecialty || 'Subject'}</p>
                  <span>{cls.studentCount ?? students.length} students</span>
                </div>
              ))}
            </div>
          )}

          <h3>Class Roster ({students.length})</h3>
          {students.length === 0 ? (
            <p className="empty-state">No students found for this class.</p>
          ) : (
            <div className="table-responsive">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Admission No</th>
                    <th>Student Name</th>
                    <th>Guardian Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td>{st.admissionNo || st.id}</td>
                      <td>{st.fullName || st.name}</td>
                      <td>{st.guardianPhone || st.parentEmail || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'attendance' && (
        <section className="academy-card">
          <form onSubmit={handleSaveAttendance}>
            <div className="section-toolbar">
              <h2>Mark Attendance</h2>
              <div className="toolbar-controls">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  aria-label="Class for attendance"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {students.length === 0 ? (
              <p className="empty-state">Select a class with enrolled students.</p>
            ) : (
              <>
                <div className="table-responsive">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th>Admission No</th>
                        <th>Student</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((st) => (
                        <tr key={st.id}>
                          <td>{st.admissionNo || st.id}</td>
                          <td>{st.fullName || st.name}</td>
                          <td>
                            <select
                              value={attendanceMap[st.id] || 'present'}
                              onChange={(e) =>
                                handleAttendanceChange(st.id, e.target.value)
                              }
                            >
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                              <option value="late">Late</option>
                              <option value="excused">Excused</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Attendance'}
                  </button>
                </div>
              </>
            )}
          </form>
        </section>
      )}

      {activeTab === 'grades' && (
        <section className="academy-card">
          <h2>Record Student Score</h2>
          <form onSubmit={handleGradeSubmit} className="academy-form-grid">
            <div className="form-group">
              <label htmlFor="grade-student">Student *</label>
              <select
                id="grade-student"
                name="studentId"
                required
                value={gradeForm.studentId}
                onChange={handleGradeChange}
              >
                <option value="">Select student</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName || st.name} ({st.admissionNo || st.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="grade-subject">Subject *</label>
              <input
                id="grade-subject"
                name="subject"
                type="text"
                required
                value={gradeForm.subject || user?.subjectSpecialty || ''}
                onChange={handleGradeChange}
                placeholder="e.g. Mathematics"
              />
            </div>

            <div className="form-group">
              <label htmlFor="grade-term">Term</label>
              <select
                id="grade-term"
                name="term"
                value={gradeForm.term}
                onChange={handleGradeChange}
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="grade-score">Score *</label>
              <input
                id="grade-score"
                name="score"
                type="number"
                step="0.5"
                min="0"
                required
                value={gradeForm.score}
                onChange={handleGradeChange}
                placeholder="e.g. 78"
              />
            </div>

            <div className="form-group">
              <label htmlFor="grade-max">Out Of</label>
              <input
                id="grade-max"
                name="maxScore"
                type="number"
                min="1"
                required
                value={gradeForm.maxScore}
                onChange={handleGradeChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="grade-remarks">Remarks</label>
              <input
                id="grade-remarks"
                name="remarks"
                type="text"
                value={gradeForm.remarks}
                onChange={handleGradeChange}
                placeholder="Optional comment"
              />
            </div>

            <div className="form-actions full-span">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Submitting...' : 'Submit Grade'}
              </button>
            </div>
          </form>

          <h3>Recently Recorded Grades</h3>
          {recentGrades.length === 0 ? (
            <p className="empty-state">No recent grades recorded yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Subject</th>
                    <th>Term</th>
                    <th>Score</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {recentGrades.map((g) => (
                    <tr key={g.id}>
                      <td>{g.studentName || g.admissionNo || g.studentId}</td>
                      <td>{g.subject}</td>
                      <td>{g.term}</td>
                      <td>
                        {g.score} / {g.maxScore ?? 100}
                      </td>
                      <td>{g.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default TeacherPortal;