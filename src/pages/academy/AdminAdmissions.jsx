import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Search,
} from 'lucide-react';
import styles from '../../styles/academy/AA.module.css';
import RSModal from '../../components/academy/RSModal';

const ROWS_PER_PAGE = 10;

const escapeCsvValue = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const SortIndicator = ({ active, direction }) => (
  <span className={styles.sortIcons} aria-hidden="true">
    <svg width="10" height="14" viewBox="0 0 10 14" fill="none">
      <path
        d="M5 1L9 5H1L5 1Z"
        fill={active && direction === 'asc' ? '#111827' : '#cbd5e1'}
      />
      <path
        d="M5 13L1 9H9L5 13Z"
        fill={active && direction === 'desc' ? '#111827' : '#cbd5e1'}
      />
    </svg>
  </span>
);

const AdminAdmissions = ({
  onNotify,
  onRefreshCounts,
  onSessionExpired,
  requireAdminPassId = true,
}) => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [sortConfig, setSortConfig] = useState({
    key: 'full_name',
    direction: 'asc',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [fetching, setFetching] = useState(true);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const showStatus = useCallback(
    (type, message) => {
      if (typeof onNotify === 'function') {
        onNotify(type, message);
        return;
      }
      if (type === 'success') {
        toast.success(message);
      } else {
        toast.error(message);
      }
    },
    [onNotify]
  );

  const loadStudents = useCallback(async () => {
    setFetching(true);
    const { data, error } = await supabase
      .from('academy_users')
      .select('*')
      .eq('role', 'student')
      .order('full_name', { ascending: true });

    if (error) {
      showStatus('error', `DB Error: ${error.message}`);
    } else {
      setStudents(data || []);
    }
    setFetching(false);
  }, [showStatus]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleRegisterNewClick = () => {
    setIsRegisterModalOpen(true);
  };

  const handleStudentClick = (studentId) => {
    navigate(`/academy/admin/student/${studentId}`);
  };

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
    setCurrentPage(1);
  };

  const availableClasses = useMemo(() => {
    const classSet = new Set(students.map(s => s.class_name).filter(Boolean));
    return ['All Classes', ...Array.from(classSet)];
  }, [students]);

  const filteredAndSortedStudents = useMemo(() => {
    let filtered = students;

    if (selectedClass !== 'all') {
      filtered = filtered.filter(student => student.class_name === selectedClass);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter((item) => (
        (item.full_name || '').toLowerCase().includes(q) ||
        (item.admission_no || '').toLowerCase().includes(q) ||
        (item.guardian_phone || '').toLowerCase().includes(q)
      ));
    }

    return [...filtered].sort((a, b) => {
      const { key, direction } = sortConfig;
      const multiplier = direction === 'asc' ? 1 : -1;

      const valA = String(a[key] || '').toLowerCase();
      const valB = String(b[key] || '').toLowerCase();
      return valA.localeCompare(valB, undefined, { numeric: true }) * multiplier;
    });
  }, [students, searchQuery, sortConfig, selectedClass]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedStudents.length / ROWS_PER_PAGE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
    return filteredAndSortedStudents.slice(
      startIndex,
      startIndex + ROWS_PER_PAGE
    );
  }, [filteredAndSortedStudents, currentPage]);

  const exportRows = useMemo(
    () =>
      filteredAndSortedStudents.map((s) => ({
        name: s.full_name || 'N/A',
        admissionNo: s.admission_no || 'N/A',
        className: s.class_name || 'Unassigned',
        guardianContact: s.guardian_phone || 'N/A',
      })),
    [filteredAndSortedStudents]
  );

  const handleExportCSV = () => {
    const headers = [
      'Name',
      'Admission No',
      'Class',
      'Guardian Contact',
    ];
    const lines = [
      headers.map(escapeCsvValue).join(','),
      ...exportRows.map((r) =>
        [
          r.name,
          r.admissionNo,
          r.className,
          r.guardianContact,
        ]
          .map(escapeCsvValue)
          .join(',')
      ),
    ];

    const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'registered-students.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="UTF-8" /></head>
        <body>
          <table border="1">
            <thead>
              <tr>
                <th>Name</th>
                <th>Admission No</th>
                <th>Class</th>
                <th>Guardian Contact</th>
              </tr>
            </thead>
            <tbody>
              ${exportRows
                .map(
                  (r) => `
                <tr>
                  <td>${escapeHtml(r.name)}</td>
                  <td>${escapeHtml(r.admissionNo)}</td>
                  <td>${escapeHtml(r.className)}</td>
                  <td>${escapeHtml(r.guardianContact)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </body>
      </html>`;

    const blob = new Blob([tableHtml], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'registered-students.xls';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintOrPdf = () => {
    const printWindow = window.open('', '_blank', 'width=1000,height=700');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Registered Students</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111827; position: relative; }
            h2 { margin: 0 0 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
            th { background: #f9fafb; font-weight: 600; }
            .watermark {
              position: absolute;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%) rotate(-45deg);
              font-size: 8rem;
              font-weight: 700;
              color: rgba(0, 0, 0, 0.04);
              white-space: nowrap;
              user-select: none;
              z-index: -1;
            }
          </style>
        </head>
        <body>
          <div class="watermark">..PEFA FiftySix Academy</div>
          <h2>Registered Students (${exportRows.length})</h2>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Admission No</th>
                <th>Class</th>
                <th>Guardian Contact</th>
              </tr>
            </thead>
            <tbody>
              ${exportRows
                .map(
                  (r) => `
                <tr>
                  <td>${escapeHtml(r.name)}</td>
                  <td>${escapeHtml(r.admissionNo)}</td>
                  <td>${escapeHtml(r.className)}</td>
                  <td>${escapeHtml(r.guardianContact)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <>
      <RSModal 
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSuccess={(message) => {
            setIsRegisterModalOpen(false);
            showStatus('success', message);
            loadStudents();
            if (onRefreshCounts) onRefreshCounts();
        }}
        onNotify={showStatus}
        onSessionExpired={onSessionExpired}
        requireAdminPassId={requireAdminPassId}
      />

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarLeft}>
            <h2>Registered Students</h2>
            <span className={styles.countPill}>{students.length}</span>
            <button
              type="button"
              onClick={handleRegisterNewClick}
              className={styles.primaryBtn}
            >
              <UserPlus size={15} aria-hidden="true" />
              <span>Register New Student</span>
            </button>
          </div>
        </div>

        {/* DataTable Controls: Export buttons (left) & Search input (right) */}
        <div className={styles.tableControls}>
          <div className={styles.exportGroup}>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handleExportCSV}
              disabled={filteredAndSortedStudents.length === 0}
            >
              CSV
            </button>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handleExportExcel}
              disabled={filteredAndSortedStudents.length === 0}
            >
              Excel
            </button>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handlePrintOrPdf}
              disabled={filteredAndSortedStudents.length === 0}
            >
              PDF
            </button>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={handlePrintOrPdf}
              disabled={filteredAndSortedStudents.length === 0}
            >
              Print
            </button>
          </div>

          <div className={styles.tableSearchWrap}>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setCurrentPage(1);
              }}
              className={styles.classFilter}
              aria-label="Filter by class"
            >
              {availableClasses.map(className => (
                <option key={className} value={className === 'All Classes' ? 'all' : className}>
                  {className}
                </option>
              ))}
            </select>
            <Search size={14} className={styles.tableSearchIcon} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search..."
              aria-label="Search students"
            />
          </div>
        </div>

        {fetching ? (
          <div className={styles.emptyBox}>Loading students...</div>
        ) : students.length === 0 ? (
          <div className={styles.emptyBox}>
            {'No students are registered yet. '}
            <button
              type="button"
              onClick={handleRegisterNewClick}
              className={styles.linkButton}
            >
              Register the first student.
            </button>
          </div>
        ) : filteredAndSortedStudents.length === 0 ? (
          <div className={styles.emptyBox}>
            No students found matching your criteria.
          </div>
        ) : (
          <>
            <div className={styles.tableWrapper}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th onClick={() => handleSort('full_name')}>
                      <div className={styles.thContent}>
                        <span>Name</span>
                        <SortIndicator
                          active={sortConfig.key === 'full_name'}
                          direction={sortConfig.direction}
                        />
                      </div>
                    </th>
                    <th onClick={() => handleSort('admission_no')}>
                      <div className={styles.thContent}>
                        <span>Admission No</span>
                        <SortIndicator
                          active={sortConfig.key === 'admission_no'}
                          direction={sortConfig.direction}
                        />
                      </div>
                    </th>
                    <th onClick={() => handleSort('class_name')}>
                      <div className={styles.thContent}>
                        <span>Class</span>
                        <SortIndicator
                          active={sortConfig.key === 'class_name'}
                          direction={sortConfig.direction}
                        />
                      </div>
                    </th>
                    <th onClick={() => handleSort('guardian_phone')}>
                      <div className={styles.thContent}>
                        <span>Guardian Contact</span>
                        <SortIndicator
                          active={sortConfig.key === 'guardian_phone'}
                          direction={sortConfig.direction}
                        />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <button
                          type="button"
                          className={styles.studentNameLink}
                          onClick={() => handleStudentClick(student.id)}
                        >
                          {student.full_name}
                        </button>
                      </td>
                      <td>{student.admission_no || 'N/A'}</td>
                      <td>{student.class_name || 'Unassigned'}</td>
                      <td>{student.guardian_phone || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.tableFooter}>
              <span className={styles.pageInfo}>
                Showing page {currentPage} of {totalPages}
              </span>

              <div className={styles.pagination}>
                {Array.from({ length: totalPages }, (_, index) => {
                  const page = index + 1;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`${styles.pageBtn} ${
                        currentPage === page ? styles.pageBtnActive : ''
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
};

export default AdminAdmissions;
