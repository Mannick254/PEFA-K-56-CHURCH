import React, { useId, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../../supabaseClient';
import styles from '../../../styles/academy/teacher/TeacherAttendanceTab.module.css';

const ATTENDANCE_OPTIONS = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'excused', label: 'Excused' },
];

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

const cx = (...names) => names.filter(Boolean).join(' ');

const getStudentName = (student) =>
  student.fullName ?? student.full_name ?? student.name ?? 'Unnamed Student';

const getAdmissionNumber = (student) => student.admission_no || 'N/A';

const formatDisplayDate = (isoDate) => {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const normalizeClassList = (rawList = []) => {
  const seen = new Set();
  const normalized = [];

  for (const item of rawList) {
    if (!item) continue;
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed.toLowerCase())) continue;
      seen.add(trimmed.toLowerCase());
      normalized.push({ id: trimmed, name: trimmed });
      continue;
    }

    const name = String(item.name ?? item.class_name ?? item.title ?? '').trim();
    const id = String(item.id ?? name).trim();
    const dedupeKey = (name || id).toLowerCase();
    if (!id || !name || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    normalized.push({ id, name });
  }

  return normalized;
};

const TeacherAttendanceTab = ({
  classes: propClasses,
  selectedClassId: propSelectedClassId,
  onSelectClass,
  attendanceDate: propAttendanceDate,
  onDateChange,
  students: propStudents,
  attendanceMap: propAttendanceMap,
  onStatusChange,
  onMarkAll,
  onSubmit,
  saving = false,
  schoolName = 'PEFA KAWANGWARE 56 ACADEMY',
  schoolSubtitle = 'Official Student Attendance Register',
  schoolLogoUrl = 'https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png',
}) => {
  const classSelectId = useId();
  const dateInputId = useId();
  const searchInputId = useId();

  const [fetchedClasses, setFetchedClasses] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [classesError, setClassesError] = useState('');

  const [internalClassId, setInternalClassId] = useState('');
  const [internalDate, setInternalDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterVisible, setIsRegisterVisible] = useState(false);
  const [queryTick, setQueryTick] = useState(0);

  const [fetchedStudents, setFetchedStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingRegister, setLoadingRegister] = useState(false);
  const [hasSavedRecordForDate, setHasSavedRecordForDate] = useState(false);
  const [internalAttendanceMap, setInternalAttendanceMap] = useState({});
  const [internalSaving, setInternalSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [viewMode, setViewMode] = useState('mark'); // 'mark' | 'register'

  const selectedClassId =
    propSelectedClassId !== undefined ? propSelectedClassId : internalClassId;
  const attendanceDate =
    propAttendanceDate !== undefined ? propAttendanceDate : internalDate;
  const attendanceMap =
    propAttendanceMap !== undefined ? propAttendanceMap : internalAttendanceMap;
  const isSaving = saving || internalSaving;

  const availableClasses =
    Array.isArray(propClasses) && propClasses.length > 0
      ? normalizeClassList(propClasses)
      : fetchedClasses;

  const selectedClassName = useMemo(() => {
    if (!selectedClassId) return '';
    const found = availableClasses.find(
      (c) => String(c.id) === String(selectedClassId)
    );
    return found?.name || selectedClassId;
  }, [availableClasses, selectedClassId]);

  const fetchAvailableClasses = useCallback(async () => {
    setLoadingClasses(true);
    setClassesError('');

    try {
      const { data: tableClasses, error: tableErr } = await supabase
        .from('classes')
        .select('id, name')
        .order('name', { ascending: true });

      if (!tableErr && Array.isArray(tableClasses) && tableClasses.length > 0) {
        setFetchedClasses(normalizeClassList(tableClasses));
        return;
      }

      const { data: studentRows, error: studentErr } = await supabase
        .from('academy_users')
        .select('class_name')
        .eq('role', 'student')
        .not('class_name', 'is', null);

      if (studentErr) {
        throw new Error(studentErr.message);
      }

      const distinctFromStudents = normalizeClassList(
        (studentRows || []).map((row) => row.class_name)
      );

      setFetchedClasses(
        distinctFromStudents.length > 0
          ? distinctFromStudents
          : DEFAULT_GRADE_CLASSES
      );
    } catch (err) {
      setClassesError(err.message || 'Unable to load classes.');
      setFetchedClasses(DEFAULT_GRADE_CLASSES);
    } finally {
      setLoadingClasses(false);
    }
  }, []);

  useEffect(() => {
    if (!Array.isArray(propClasses) || propClasses.length === 0) {
      fetchAvailableClasses();
    }
  }, [propClasses, fetchAvailableClasses]);

  // 1. Load students only when attendance view is explicitly requested/shown
  useEffect(() => {
    if (!isRegisterVisible) return;
    if (propStudents !== undefined) return;

    if (!selectedClassId || !selectedClassName) {
      setFetchedStudents([]);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingStudents(true);
      try {
        const { data, error } = await supabase
          .from('academy_users')
          .select('id, full_name, admission_no, class_name')
          .eq('role', 'student')
          .eq('class_name', selectedClassName)
          .order('full_name', { ascending: true });

        if (!cancelled && !error) {
          setFetchedStudents(data || []);
        }
      } finally {
        if (!cancelled) {
          setLoadingStudents(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isRegisterVisible, propStudents, selectedClassId, selectedClassName, queryTick]);

  const students = propStudents !== undefined ? propStudents : fetchedStudents;

  // 2. Load saved attendance records for selected class + date when visible
  useEffect(() => {
    if (!isRegisterVisible) return;

    if (propAttendanceMap !== undefined) {
      const synced = {};
      for (const student of students) {
        synced[student.id] = {
          status: propAttendanceMap?.[student.id]?.status || 'present',
          remarks: propAttendanceMap?.[student.id]?.remarks || '',
        };
      }
      setInternalAttendanceMap(synced);
      return;
    }

    if (!selectedClassName || !attendanceDate || students.length === 0) {
      setHasSavedRecordForDate(false);
      const blankMap = {};
      for (const student of students) {
        blankMap[student.id] = { status: 'present', remarks: '' };
      }
      setInternalAttendanceMap(blankMap);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingRegister(true);
      setFeedback({ type: '', message: '' });

      try {
        const studentIds = students.map((s) => s.id);
        const { data, error } = await supabase
          .from('student_attendance')
          .select('student_id, status, remarks')
          .eq('attendance_date', attendanceDate)
          .in('student_id', studentIds);

        if (cancelled) return;
        if (error) throw new Error(error.message);

        const savedByStudentId = new Map(
          (data || []).map((row) => [String(row.student_id), row])
        );

        setHasSavedRecordForDate(savedByStudentId.size > 0);

        const nextMap = {};
        for (const student of students) {
          const saved = savedByStudentId.get(String(student.id));
          nextMap[student.id] = {
            status: saved?.status || 'present',
            remarks: saved?.remarks || '',
          };
        }
        setInternalAttendanceMap(nextMap);
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            message: `Could not load register for ${formatDisplayDate(attendanceDate)}: ${err.message}`,
          });
        }
      } finally {
        if (!cancelled) {
          setLoadingRegister(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isRegisterVisible, propAttendanceMap, selectedClassName, attendanceDate, students, queryTick]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((student) => {
      const name = getStudentName(student).toLowerCase();
      const adm = getAdmissionNumber(student).toLowerCase();
      return name.includes(q) || adm.includes(q);
    });
  }, [students, searchQuery]);

  const summary = useMemo(() => {
    const counts = {
      total: students.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    for (const student of students) {
      const status = attendanceMap[student.id]?.status ?? 'present';
      if (counts[status] !== undefined) {
        counts[status] += 1;
      }
    }

    return counts;
  }, [students, attendanceMap]);

  const handleClassChange = (nextClassId) => {
    setFeedback({ type: '', message: '' });
    if (propSelectedClassId === undefined) {
      setInternalClassId(nextClassId);
    }
    onSelectClass?.(nextClassId);
    if (!nextClassId) {
      setIsRegisterVisible(false);
    }
  };

  const handleDateChange = (nextDate) => {
    setFeedback({ type: '', message: '' });
    if (propAttendanceDate === undefined) {
      setInternalDate(nextDate);
    }
    onDateChange?.(nextDate);
  };

  const handleShowRegister = () => {
    if (!selectedClassId) {
      setFeedback({
        type: 'error',
        message: 'Please select a class first to view or check the attendance register.',
      });
      return;
    }
    setFeedback({ type: '', message: '' });
    setIsRegisterVisible(true);
    setQueryTick((n) => n + 1);
  };

  const handleHideRegister = () => {
    setIsRegisterVisible(false);
    setSearchQuery('');
    setFeedback({ type: '', message: '' });
  };

  const handleStatusChange = (studentId, status) => {
    const newMap = {
      ...attendanceMap,
      [studentId]: { ...attendanceMap[studentId], status },
    };
    if (propAttendanceMap === undefined) setInternalAttendanceMap(newMap);
    onStatusChange?.(studentId, status);
  };

  const handleRemarkChange = (studentId, remarks) => {
    const newMap = {
      ...attendanceMap,
      [studentId]: { ...attendanceMap[studentId], remarks },
    };
    if (propAttendanceMap === undefined) setInternalAttendanceMap(newMap);
  };

  const handleMarkAll = (status) => {
    const newMap = {};
    for (const student of students) {
      newMap[student.id] = { ...attendanceMap[student.id], status };
    }
    if (propAttendanceMap === undefined) setInternalAttendanceMap(newMap);
    onMarkAll?.(status);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isRegisterVisible) return;

    if (onSubmit) {
      onSubmit();
      return;
    }

    if (!selectedClassId || !attendanceDate || students.length === 0) return;

    setInternalSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const payload = students.map((student) => ({
        student_id: student.id,
        class_name: selectedClassName,
        attendance_date: attendanceDate,
        status: attendanceMap[student.id]?.status ?? 'present',
        remarks: (attendanceMap[student.id]?.remarks ?? '').trim(),
      }));

      const { error } = await supabase
        .from('student_attendance')
        .upsert(payload, { onConflict: 'student_id,attendance_date' });

      if (error) {
        throw new Error(error.message);
      }

      setHasSavedRecordForDate(true);
      setFeedback({
        type: 'success',
        message: `Attendance register saved for ${selectedClassName} (${formatDisplayDate(attendanceDate)}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to save attendance register.',
      });
    } finally {
      setInternalSaving(false);
    }
  };

  const buildPrintableDocumentHtml = useCallback(() => {
    const displayDate = formatDisplayDate(attendanceDate);
    const generatedAt = new Date().toLocaleString('en-KE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const rowsHtml = filteredStudents
      .map((student, index) => {
        const status = attendanceMap[student.id]?.status ?? 'present';
        const remarks = attendanceMap[student.id]?.remarks ?? '';
        const statusLabel =
          ATTENDANCE_OPTIONS.find((opt) => opt.value === status)?.label ||
          status;

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(getAdmissionNumber(student))}</td>
            <td><strong>${escapeHtml(getStudentName(student))}</strong></td>
            <td><span class="badge badge-${escapeHtml(status)}">${escapeHtml(statusLabel)}</span></td>
            <td>${escapeHtml(remarks || '—')}</td>
          </tr>
        `;
      })
      .join('');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(selectedClassName)} Attendance Register - ${escapeHtml(displayDate)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm;
    }
    * { box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1e293b;
      margin: 0;
      padding: 16px;
      background: #ffffff;
      position: relative;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .watermark {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-32deg);
      font-size: 42px;
      font-weight: 800;
      letter-spacing: 4px;
      color: rgba(26, 54, 93, 0.07);
      white-space: nowrap;
      pointer-events: none;
      user-select: none;
      z-index: 0;
      text-transform: uppercase;
    }
    .sheet {
      position: relative;
      z-index: 1;
      max-width: 900px;
      margin: 0 auto;
    }
    .doc-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      border-bottom: 3px solid #1a365d;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand img {
      width: 52px;
      height: 52px;
      object-fit: contain;
    }
    .brand h1 {
      margin: 0;
      font-size: 19px;
      color: #1a365d;
    }
    .brand p {
      margin: 3px 0 0;
      font-size: 12.5px;
      color: #475569;
      font-weight: 600;
    }
    .meta-box {
      text-align: right;
      font-size: 12px;
      line-height: 1.55;
      color: #334155;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
      margin-bottom: 16px;
    }
    .stat-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
      background: rgba(248, 250, 252, 0.9);
      text-align: center;
    }
    .stat-card .num {
      display: block;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }
    .stat-card .lbl {
      font-size: 10.5px;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 600;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }
    th {
      background: #1a365d;
      color: #ffffff;
      text-align: left;
      padding: 9px 10px;
    }
    td {
      border-bottom: 1px solid #e2e8f0;
      padding: 8px 10px;
    }
    .badge {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .badge-present { background: #dcfce7; color: #166534; }
    .badge-absent  { background: #fee2e2; color: #991b1b; }
    .badge-late    { background: #fef3c7; color: #92400e; }
    .badge-excused { background: #e0e7ff; color: #3730a3; }
    .doc-footer {
      margin-top: 24px;
      padding-top: 12px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 12px;
      color: #475569;
    }
    .sig-line {
      margin-top: 24px;
      border-top: 1px solid #64748b;
      width: 200px;
      padding-top: 4px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="watermark">${escapeHtml(schoolName)}</div>
  <div class="sheet">
    <header class="doc-header">
      <div class="brand">
        ${schoolLogoUrl ? `<img src="${escapeHtml(schoolLogoUrl)}" alt="School Logo" />` : ''}
        <div>
          <h1>${escapeHtml(schoolName)}</h1>
          <p>${escapeHtml(schoolSubtitle)}</p>
        </div>
      </div>
      <div class="meta-box">
        <div><strong>Class:</strong> ${escapeHtml(selectedClassName)}</div>
        <div><strong>Date:</strong> ${escapeHtml(displayDate)}</div>
        <div><strong>Status:</strong> ${hasSavedRecordForDate ? 'Saved Register' : 'Draft / Unsaved'}</div>
        <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
      </div>
    </header>

    <section class="summary-grid">
      <div class="stat-card"><span class="num">${summary.total}</span><span class="lbl">Total</span></div>
      <div class="stat-card"><span class="num">${summary.present}</span><span class="lbl">Present</span></div>
      <div class="stat-card"><span class="num">${summary.absent}</span><span class="lbl">Absent</span></div>
      <div class="stat-card"><span class="num">${summary.late}</span><span class="lbl">Late</span></div>
      <div class="stat-card"><span class="num">${summary.excused}</span><span class="lbl">Excused</span></div>
    </section>

    <table>
      <thead>
        <tr>
          <th style="width: 44px;">#</th>
          <th style="width: 125px;">Adm. No.</th>
          <th>Student Name</th>
          <th style="width: 115px;">Status</th>
          <th>Remarks</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <footer class="doc-footer">
      <div><div class="sig-line">Class Teacher Signature</div></div>
      <div><div class="sig-line">Headteacher / Stamp</div></div>
    </footer>
  </div>
</body>
</html>`;
  }, [
    attendanceDate,
    attendanceMap,
    filteredStudents,
    hasSavedRecordForDate,
    schoolLogoUrl,
    schoolName,
    schoolSubtitle,
    selectedClassName,
    summary,
  ]);

  const handlePrintRegister = () => {
    if (!isRegisterVisible || !selectedClassId || filteredStudents.length === 0) return;
    const html = buildPrintableDocumentHtml();
    const printWindow = window.open('', '_blank', 'width=960,height=780');
    if (!printWindow) {
      setFeedback({
        type: 'error',
        message: 'Pop-up blocked. Please allow pop-ups or use Download Register.',
      });
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };

  const handleDownloadRegister = () => {
    if (!isRegisterVisible || !selectedClassId || filteredStudents.length === 0) return;
    const html = buildPrintableDocumentHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeClass = selectedClassName.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_${safeClass}_${attendanceDate}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <div className={styles.controls}>
        <div className={styles.controlGroup}>
          <label htmlFor={classSelectId} className={styles.label}>Class</label>
          <select
            id={classSelectId}
            value={selectedClassId}
            onChange={(e) => handleClassChange(e.target.value)}
            className={styles.select}
            disabled={loadingClasses}
          >
            <option value="">{loadingClasses ? 'Loading...' : 'Select a class'}</option>
            {availableClasses.map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
          {classesError && (
            <span className={styles.errorText} role="alert">{classesError}</span>
          )}
        </div>

        <div className={styles.controlGroup}>
          <label htmlFor={dateInputId} className={styles.label}>Date</label>
          <input
            id={dateInputId}
            type="date"
            value={attendanceDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className={styles.input}
            required
          />
        </div>

        <div className={styles.lookupActions}>
          <button
            type="button"
            className={styles.primaryLookupBtn}
            onClick={handleShowRegister}
            disabled={!selectedClassId || loadingStudents || loadingRegister}
          >
            {isRegisterVisible ? 'Refresh Register' : 'View / Check Register'}
          </button>

          {isRegisterVisible && (
            <button
              type="button"
              className={styles.secondaryLookupBtn}
              onClick={handleHideRegister}
            >
              Hide
            </button>
          )}
        </div>
      </div>

      {feedback.message && (
        <p
          role="status"
          className={cx(
            styles.feedback,
            feedback.type === 'error' ? styles.feedbackError : styles.feedbackSuccess
          )}
        >
          {feedback.message}
        </p>
      )}

      {!isRegisterVisible ? (
        <div className={styles.hiddenPrompt}>
          <p className={styles.hiddenPromptText}>
            Attendance register is hidden. Select a <strong>Class</strong> and <strong>Date</strong> above, then tap <strong>View / Check Register</strong> to load or mark attendance.
          </p>
        </div>
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.summaryStats}>
              <strong>{selectedClassName}</strong>
              <span>• {formatDisplayDate(attendanceDate)}</span>
              <span className={hasSavedRecordForDate ? styles.badgeSaved : styles.badgeUnsaved}>
                {loadingRegister
                  ? 'Checking...'
                  : hasSavedRecordForDate
                  ? 'Saved Register'
                  : 'Not Yet Saved'}
              </span>
              <span className={styles.statPill}>Present: <strong>{summary.present}</strong></span>
              <span className={styles.statPill}>Absent: <strong>{summary.absent}</strong></span>
              <span className={styles.statPill}>Late: <strong>{summary.late}</strong></span>
              <span className={styles.statPill}>Excused: <strong>{summary.excused}</strong></span>
            </div>

            <div className={styles.actionGroup}>
              <button
                type="button"
                className={styles.actionButton}
                disabled={students.length === 0 || isSaving}
                onClick={() => handleMarkAll('present')}
              >
                All Present
              </button>
              <button
                type="button"
                className={styles.actionButton}
                disabled={students.length === 0 || isSaving}
                onClick={() => handleMarkAll('absent')}
              >
                All Absent
              </button>
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => setViewMode(viewMode === 'mark' ? 'register' : 'mark')}
              >
                {viewMode === 'mark' ? 'Register Sheet' : 'Marking Cards'}
              </button>
              <button
                type="button"
                className={styles.actionButton}
                onClick={handlePrintRegister}
                disabled={filteredStudents.length === 0}
              >
                Print / PDF
              </button>
              <button
                type="button"
                className={styles.actionButton}
                onClick={handleDownloadRegister}
                disabled={filteredStudents.length === 0}
              >
                Download
              </button>
            </div>
          </div>

          {students.length > 0 && (
            <div className={styles.searchBar}>
              <label htmlFor={searchInputId} className="sr-only">
                Search student
              </label>
              <input
                id={searchInputId}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student by name or admission number..."
                className={styles.searchInput}
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={() => setSearchQuery('')}
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {loadingStudents || loadingRegister ? (
            <p className={styles.emptyState}>
              {loadingStudents
                ? 'Loading students...'
                : `Loading attendance for ${formatDisplayDate(attendanceDate)}...`}
            </p>
          ) : students.length === 0 ? (
            <p className={styles.emptyState}>
              No students found for {selectedClassName}.
            </p>
          ) : filteredStudents.length === 0 ? (
            <p className={styles.emptyState}>
              No students match &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : viewMode === 'register' ? (
            <div className={styles.registerSheet}>
              <div aria-hidden="true" className={styles.watermark}>
                {schoolName}
              </div>

              <div className={styles.registerHeader}>
                <h3 className={styles.registerTitle}>{schoolName}</h3>
                <p className={styles.registerMeta}>
                  Class: <strong>{selectedClassName}</strong> • Date:{' '}
                  <strong>{formatDisplayDate(attendanceDate)}</strong> • Showing:{' '}
                  <strong>{filteredStudents.length}</strong> / {summary.total}
                </p>
              </div>

              <div className={styles.tableWrapper}>
                <table className={styles.registerTable}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Adm. No.</th>
                      <th>Student Name</th>
                      <th>Status</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student, idx) => {
                      const status = attendanceMap[student.id]?.status ?? 'present';
                      const remarks = attendanceMap[student.id]?.remarks ?? '';
                      const statusLabel =
                        ATTENDANCE_OPTIONS.find((opt) => opt.value === status)?.label ||
                        status;

                      return (
                        <tr key={student.id}>
                          <td data-label="#">{idx + 1}</td>
                          <td data-label="Adm. No.">{getAdmissionNumber(student)}</td>
                          <td data-label="Student Name" className={styles.tableNameCell}>
                            {getStudentName(student)}
                          </td>
                          <td data-label="Status">
                            <span className={cx(styles.statusBadge, styles[`badge_${status}`])}>
                              {statusLabel}
                            </span>
                          </td>
                          <td data-label="Remarks">{remarks || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
              <div className={styles.rosterGrid}>
                {filteredStudents.map((student) => {
                  const studentName = getStudentName(student);
                  const admissionNo = getAdmissionNumber(student);
                  const currentStatus = attendanceMap[student.id]?.status ?? 'present';
                  const currentRemarks = attendanceMap[student.id]?.remarks ?? '';

                  return (
                    <div key={student.id} className={styles.studentCard}>
                      <div className={styles.studentHeader}>
                        <span className={styles.studentName}>{studentName}</span>
                        <span className={styles.admissionNo}>{admissionNo}</span>
                      </div>
                      <div
                        className={styles.statusSelector}
                        role="radiogroup"
                        aria-label={`Attendance for ${studentName}`}
                      >
                        {ATTENDANCE_OPTIONS.map(({ value, label }) => (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={currentStatus === value}
                            className={cx(
                              styles.statusButton,
                              styles[value],
                              currentStatus === value && styles.selected
                            )}
                            onClick={() => handleStatusChange(student.id, value)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        className={styles.remarksInput}
                        placeholder="Add remarks (optional)"
                        value={currentRemarks}
                        onChange={(e) => handleRemarkChange(student.id, e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>

              <div className={styles.footer}>
                <button
                  type="submit"
                  className={styles.saveButton}
                  disabled={isSaving}
                  aria-busy={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </form>
  );
};

export default TeacherAttendanceTab;