
import React, { useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import styles from '../../../styles/academy/teacher/AttendanceRegisterModal.module.css';
import { X, Printer, Download } from 'lucide-react';

const ATTENDANCE_OPTIONS = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'excused', label: 'Excused' },
];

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

const AttendanceRegisterModal = ({
  isOpen,
  onClose,
  students,
  attendanceMap,
  attendanceDate,
  selectedClassName,
  hasSavedRecordForDate,
  schoolName = 'PEFA KAWANGWARE 56 ACADEMY',
  schoolSubtitle = 'Official Student Attendance Register',
  schoolLogoUrl = 'https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png',
}) => {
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

  const buildPrintableDocumentHtml = useCallback(() => {
    const displayDate = formatDisplayDate(attendanceDate);
    const generatedAt = new Date().toLocaleString('en-KE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const rowsHtml = students
      .map((student, index) => {
        const status = attendanceMap[student.id]?.status ?? 'present';
        const remarks = attendanceMap[student.id]?.remarks ?? '';
        const statusLabel =
          ATTENDANCE_OPTIONS.find((opt) => opt.value === status)?.label || status;

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(getAdmissionNumber(student))}</td>
            <td><strong>${escapeHtml(getStudentName(student))}</strong></td>
            <td><span class="badge badge-${escapeHtml(status)}">${escapeHtml(
          statusLabel
        )}</span></td>
            <td>${escapeHtml(remarks || '—')}</td>
          </tr>
        `;
      })
      .join('');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(selectedClassName)} Attendance Register - ${escapeHtml(
      displayDate
    )}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; color: #1e293b; margin: 0; padding: 16px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-32deg); font-size: 42px; font-weight: 800; letter-spacing: 4px; color: rgba(26, 54, 93, 0.07); white-space: nowrap; z-index: 0; }
    .sheet { max-width: 900px; margin: 0 auto; }
    .doc-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #1a365d; padding-bottom: 12px; margin-bottom: 16px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img { width: 52px; height: 52px; }
    .brand h1 { margin: 0; font-size: 19px; color: #1a365d; }
    .brand p { margin: 3px 0 0; font-size: 12.5px; color: #475569; font-weight: 600; }
    .meta-box { text-align: right; font-size: 12px; line-height: 1.55; color: #334155; }
    .summary-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 16px; }
    .stat-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; text-align: center; }
    .stat-card .num { font-size: 18px; font-weight: 700; }
    .stat-card .lbl { font-size: 10.5px; text-transform: uppercase; color: #64748b; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th { background: #1a365d; color: #ffffff; text-align: left; padding: 9px 10px; }
    td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; }
    .badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .badge-present { background: #dcfce7; color: #166534; }
    .badge-absent  { background: #fee2e2; color: #991b1b; }
    .badge-late    { background: #fef3c7; color: #92400e; }
    .badge-excused { background: #e0e7ff; color: #3730a3; }
    .doc-footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 12px; color: #475569; }
    .sig-line { margin-top: 24px; border-top: 1px solid #64748b; width: 200px; padding-top: 4px; }
  </style>
</head>
<body>
  <div class="watermark">${escapeHtml(schoolName)}</div>
  <div class="sheet">
    <header class="doc-header">
      <div class="brand">
        ${schoolLogoUrl ? `<img src="${escapeHtml(schoolLogoUrl)}" alt="" />` : ''}
        <div><h1>${escapeHtml(schoolName)}</h1><p>${escapeHtml(
      schoolSubtitle
    )}</p></div>
      </div>
      <div class="meta-box">
        <div><strong>Class:</strong> ${escapeHtml(selectedClassName)}</div>
        <div><strong>Date:</strong> ${escapeHtml(displayDate)}</div>
        <div><strong>Status:</strong> ${
          hasSavedRecordForDate ? 'Saved' : 'Draft'
        }</div>
        <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
      </div>
    </header>
    <section class="summary-grid">
      <div class="stat-card"><span class="num">${
        summary.total
      }</span><span class="lbl">Total</span></div>
      <div class="stat-card"><span class="num">${
        summary.present
      }</span><span class="lbl">Present</span></div>
      <div class="stat-card"><span class="num">${
        summary.absent
      }</span><span class="lbl">Absent</span></div>
      <div class="stat-card"><span class="num">${
        summary.late
      }</span><span class="lbl">Late</span></div>
      <div class="stat-card"><span class="num">${
        summary.excused
      }</span><span class="lbl">Excused</span></div>
    </section>
    <table>
      <thead><tr><th style="width:44px">#</th><th style="width:125px">Adm. No.</th><th>Student Name</th><th style="width:115px">Status</th><th>Remarks</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <footer class="doc-footer">
      <div><div class="sig-line">Class Teacher</div></div>
      <div><div class="sig-line">Headteacher</div></div>
    </footer>
  </div>
</body>
</html>`;
  }, [
    students,
    attendanceMap,
    attendanceDate,
    selectedClassName,
    hasSavedRecordForDate,
    schoolName,
    schoolSubtitle,
    schoolLogoUrl,
    summary,
  ]);

  const handlePrint = () => {
    const html = buildPrintableDocumentHtml();
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleDownload = () => {
    const html = buildPrintableDocumentHtml();
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-register-${selectedClassName.replace(
      / /g,
      '_'
    )}-${attendanceDate}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return createPortal(
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <header className={styles.modalHeader}>
          <h2>Attendance Register</h2>
          <button onClick={onClose} className={styles.closeButton}>
            <X size={20} />
          </button>
        </header>
        <div className={styles.modalBody}>
          <div className={styles.registerSheet}>
            <div aria-hidden="true" className={styles.watermark}>
              {schoolName}
            </div>
            <div className={styles.registerHeader}>
              <h3 className={styles.registerTitle}>{schoolName}</h3>
              <p className={styles.registerMeta}>
                Class: <strong>{selectedClassName}</strong> • Date: {' '}
                <strong>{formatDisplayDate(attendanceDate)}</strong>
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
                  {students.map((student, idx) => {
                    const status = attendanceMap[student.id]?.status ?? 'present';
                    const remarks = attendanceMap[student.id]?.remarks ?? '';
                    const statusLabel =
                      ATTENDANCE_OPTIONS.find((opt) => opt.value === status)
                        ?.label || status;

                    return (
                      <tr key={student.id}>
                        <td>{idx + 1}</td>
                        <td>{getAdmissionNumber(student)}</td>
                        <td className={styles.tableNameCell}>
                          {getStudentName(student)}
                        </td>
                        <td>
                          <span
                            className={`${styles.statusBadge} ${styles[`badge_${status}`]}`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td>{remarks || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <footer className={styles.modalFooter}>
          <button className={styles.footerActionButton} onClick={handleDownload}>
            <Download size={16} />
            Download
          </button>
          <button
            className={`${styles.footerActionButton} ${styles.primaryActionButton}`}
            onClick={handlePrint}>
            <Printer size={16} />
            Print Register
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
};

export default AttendanceRegisterModal;
