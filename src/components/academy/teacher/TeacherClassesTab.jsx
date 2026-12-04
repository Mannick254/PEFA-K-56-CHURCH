import React, { useState, useMemo } from 'react';
import styles from '../../../styles/academy/teacher/TeacherClassesTab.module.css';

const getStudentName = (st) =>
  st.fullName || st.full_name || st.name || 'Unnamed Student';

const getAdmissionNo = (st) =>
  st.admissionNo || st.admission_no || '—';

const getGuardianContact = (st) =>
  st.guardianPhone ||
  st.guardian_phone ||
  st.parentContact ||
  st.parent_contact ||
  st.parentEmail ||
  st.parent_email ||
  '';

const TeacherClassesTab = ({
  classes = [],
  selectedClassId = '',
  onSelectClass,
  students = [],
  defaultSubject = '',
  onJumpToTab,
}) => {
  const [classSearch, setClassSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [inspectedStudent, setInspectedStudent] = useState(null);

  const selectedClass = useMemo(
    () => classes.find((c) => String(c.id) === String(selectedClassId)) || null,
    [classes, selectedClassId]
  );

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter((cls) => {
      const name = String(cls.name || cls.title || '').toLowerCase();
      const subj = String(cls.subject || defaultSubject || '').toLowerCase();
      return name.includes(q) || subj.includes(q);
    });
  }, [classes, classSearch, defaultSubject]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter((st) => {
      const name = getStudentName(st).toLowerCase();
      const adm = String(getAdmissionNo(st)).toLowerCase();
      const contact = String(getGuardianContact(st)).toLowerCase();
      return name.includes(q) || adm.includes(q) || contact.includes(q);
    });
  }, [students, studentSearch]);

  const handleCopyContact = async (e, studentId, contact) => {
    e.stopPropagation();
    if (!contact) return;
    try {
      await navigator.clipboard.writeText(contact);
      setCopiedId(studentId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  const handleExportCsv = () => {
    if (filteredStudents.length === 0) return;

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const className = selectedClass?.name || selectedClassId || 'Class';
    const headers = ['Admission No', 'Student Name', 'Class', 'Guardian Contact'];
    const rows = filteredStudents.map((st) => [
      getAdmissionNo(st),
      getStudentName(st),
      st.className || st.class_name || className,
      getGuardianContact(st) || 'N/A',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${className.toLowerCase().replace(/\s+/g, '-')}-roster.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.container}>
      {/* Left Column: Class List */}
      <aside className={styles.sidebar}>
        <div className={styles.sectionHeader}>
          <h3>Assigned Classes ({classes.length})</h3>
        </div>

        {classes.length > 4 && (
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Filter classes..."
            value={classSearch}
            onChange={(e) => setClassSearch(e.target.value)}
            aria-label="Filter classes"
          />
        )}

        {filteredClasses.length > 0 ? (
          <div className={styles.classesList}>
            {filteredClasses.map((cls) => {
              const isSelected = String(cls.id) === String(selectedClassId);
              const count =
                isSelected && students.length > 0
                  ? students.length
                  : cls.studentCount ?? cls.student_count ?? null;

              return (
                <div
                  key={cls.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  className={`${styles.classItem} ${
                    isSelected ? styles.selected : ''
                  }`}
                  onClick={() => {
                    onSelectClass?.(String(cls.id));
                    setInspectedStudent(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectClass?.(String(cls.id));
                      setInspectedStudent(null);
                    }
                  }}
                >
                  <div className={styles.classItemTop}>
                    <strong>{cls.name || cls.title}</strong>
                    {count !== null && (
                      <span className={styles.countPill}>{count}</span>
                    )}
                  </div>
                  <p>{cls.subject || defaultSubject || 'General Subject'}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={styles.noStudents}>
            {classes.length === 0
              ? 'No classes assigned yet.'
              : 'No classes match your filter.'}
          </p>
        )}
      </aside>

      {/* Right Column: Student Roster & Quick Actions */}
      <div className={styles.rosterContainer}>
        <div className={styles.rosterTopBar}>
          <div>
            <h3>
              {selectedClass ? `${selectedClass.name} Roster` : 'Class Roster'} (
              {filteredStudents.length}
              {filteredStudents.length !== students.length
                ? ` of ${students.length}`
                : ''}
              )
            </h3>
            <p className={styles.rosterSubtext}>
              {selectedClass
                ? `Subject: ${
                    selectedClass.subject || defaultSubject || 'All Subjects'
                  }`
                : 'Select a class on the left to manage students'}
            </p>
          </div>

          {selectedClass && onJumpToTab && (
            <div className={styles.quickActions}>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => onJumpToTab('attendance')}
              >
                Take Attendance
              </button>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => onJumpToTab('grades')}
              >
                Enter Grades
              </button>
              <button
                type="button"
                className={styles.actionBtnSecondary}
                onClick={() => onJumpToTab('lessons')}
              >
                Post Lesson
              </button>
            </div>
          )}
        </div>

        {students.length > 0 && (
          <div className={styles.toolbar}>
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Search by student name, admission no, or phone..."
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              aria-label="Search students in class"
            />
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handleExportCsv}
              disabled={filteredStudents.length === 0}
            >
              Export CSV
            </button>
          </div>
        )}

        {inspectedStudent && (
          <div className={styles.studentDrawer} role="region" aria-label="Student Details">
            <div className={styles.drawerHeader}>
              <div>
                <span className={styles.drawerBadge}>Student Profile</span>
                <h4>{getStudentName(inspectedStudent)}</h4>
              </div>
              <button
                type="button"
                className={styles.closeDrawerBtn}
                onClick={() => setInspectedStudent(null)}
                aria-label="Close student details"
              >
                &times;
              </button>
            </div>
            <dl className={styles.drawerGrid}>
              <div>
                <dt>Admission No</dt>
                <dd>{getAdmissionNo(inspectedStudent)}</dd>
              </div>
              <div>
                <dt>Class</dt>
                <dd>
                  {inspectedStudent.className ||
                    inspectedStudent.class_name ||
                    selectedClass?.name ||
                    '—'}
                </dd>
              </div>
              <div>
                <dt>Guardian Contact</dt>
                <dd>{getGuardianContact(inspectedStudent) || 'Not provided'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  {inspectedStudent.is_active === false ? 'Inactive' : 'Active'}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {students.length === 0 ? (
          <p className={styles.noStudents}>
            {selectedClass
              ? 'No students enrolled in this class yet.'
              : 'Select a class to see the student roster.'}
          </p>
        ) : filteredStudents.length === 0 ? (
          <p className={styles.noStudents}>
            No students match &ldquo;{studentSearch}&rdquo;.
          </p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.rosterTable}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Admission No</th>
                  <th>Student Name</th>
                  <th>Guardian Contact</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((st, idx) => {
                  const contact = getGuardianContact(st);
                  const isPhone = contact && !contact.includes('@');
                  const isInspected = inspectedStudent?.id === st.id;

                  return (
                    <tr
                      key={st.id}
                      className={isInspected ? styles.activeRow : ''}
                      onClick={() => setInspectedStudent(st)}
                    >
                      <td className={styles.indexCell}>{idx + 1}</td>
                      <td>
                        <span className={styles.admBadge}>
                          {getAdmissionNo(st)}
                        </span>
                      </td>
                      <td className={styles.nameCell}>{getStudentName(st)}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {contact ? (
                          <div className={styles.contactCell}>
                            {isPhone ? (
                              <a
                                href={`tel:${contact}`}
                                className={styles.contactLink}
                              >
                                {contact}
                              </a>
                            ) : (
                              <a
                                href={`mailto:${contact}`}
                                className={styles.contactLink}
                              >
                                {contact}
                              </a>
                            )}
                            <button
                              type="button"
                              className={styles.copyBtn}
                              onClick={(e) =>
                                handleCopyContact(e, st.id, contact)
                              }
                              title="Copy contact"
                            >
                              {copiedId === st.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        ) : (
                          <span className={styles.muted}>—</span>
                        )}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={styles.viewBtn}
                          onClick={() =>
                            setInspectedStudent(isInspected ? null : st)
                          }
                        >
                          {isInspected ? 'Hide' : 'Details'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherClassesTab;