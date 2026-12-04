import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Edit2,
  Trash2,
  DollarSign,
  X,
  Download,
  Printer,
  FileText,
} from 'lucide-react';
import styles from '../../styles/academy/teacher/StudentProfile.module.css';
import Skeleton from '../../components/Skeleton';
import AdminNavbar from '../../components/academy/AdminNavbar';
import adminStyles from '../../styles/academy/AcademyAdmin.module.css';

const GENDER_OPTIONS = ['Boy', 'Girl'];
const TERM_OPTIONS = ['Term 1', 'Term 2', 'Term 3'];

const SCHOOL_INFO = {
  name: 'PEFA FiftySix Academy',
  tagline: 'Excellence in Character & Learning',
  address: 'Nairobi, Kenya',
  phone: 'N/A',
  email: 'info@pefafiftysixacademy.ac.ke',
  logoUrl: '', // Optional: set a public logo URL (e.g. '/logo.png' or full URL)
};

const formatKes = (amount) =>
  `KES ${Number(amount || 0).toLocaleString('en-KE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const formatDateDisplay = (dateStr) => {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const getGuardianPhone = (record) =>
  record?.guardian_phone ?? record?.parent_contact ?? '';

const EMPTY_FEE_ACCOUNT = {
  id: null,
  student_id: null,
  currency: 'KES',
  current_term: 'Term 1',
  total_billed: 0,
  total_paid: 0,
  balance: 0,
};

const classifyTransaction = (tx) => {
  const desc = String(tx?.description || '').toLowerCase();
  const isCharge =
    desc.includes('charge') ||
    desc.includes('bill') ||
    (desc.includes('fee') && desc.includes('term')) ||
    desc.includes('invoice');
  return isCharge ? 'charge' : 'payment';
};

/* =========================================================
   Zero-Dependency PDF Statement Builder (A4 PDF 1.4)
   ========================================================= */
const sanitizePdfText = (val) =>
  String(val ?? '')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ');

const escapePdfLiteral = (str) =>
  sanitizePdfText(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const estimatePdfTextWidth = (text, fontSize, isBold = false) => {
  const clean = sanitizePdfText(text);
  let units = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if ('iIl1.,:;\'!| '.includes(ch)) units += 0.28;
    else if ('fjrt()-/'.includes(ch)) units += 0.35;
    else if ('mwMW@%'.includes(ch)) units += 0.82;
    else if (ch >= 'A' && ch <= 'Z') units += isBold ? 0.7 : 0.66;
    else if (ch >= '0' && ch <= '9') units += 0.56;
    else units += isBold ? 0.56 : 0.52;
  }
  return units * fontSize;
};

const wrapPdfText = (text, maxWidth, fontSize, isBold = false) => {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return ['-'];

  const words = clean.split(/\s+/);
  const lines = [];
  let current = '';

  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (estimatePdfTextWidth(candidate, fontSize, isBold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = '';
      }
      if (estimatePdfTextWidth(word, fontSize, isBold) <= maxWidth) {
        current = word;
      } else {
        // Hard-break long unbroken strings (e.g. UUIDs or long refs)
        let chunk = '';
        for (let i = 0; i < word.length; i += 1) {
          const next = chunk + word[i];
          if (estimatePdfTextWidth(next, fontSize, isBold) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = word[i];
          } else {
            chunk = next;
          }
        }
        current = chunk;
      }
    }
  });

  if (current) lines.push(current);
  return lines.length > 0 ? lines : ['-'];
};

const buildStatementPdfBlob = ({
  student,
  feeAccount,
  statementRows,
  activeTerm,
}) => {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN = 40;
  const CONTENT_W = PAGE_W - MARGIN * 2; // 515
  const BOTTOM_LIMIT = 65;

  const billed = Number(feeAccount.total_billed || 0);
  const paid = Number(feeAccount.total_paid || 0);
  const bal =
    feeAccount.balance != null ? Number(feeAccount.balance) : billed - paid;
  const generatedAt = new Date().toLocaleString('en-KE');
  const phone = getGuardianPhone(student) || '-';
  const initials =
    SCHOOL_INFO.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase() || 'PFA';

  const pages = [];
  let ops = [];
  let y = PAGE_H - 42;

  const drawText = (text, x, yPos, size = 10, isBold = false, rgb = '0.07 0.09 0.15') => {
    const font = isBold ? '/F2' : '/F1';
    ops.push(
      `BT ${font} ${size} Tf ${rgb} rg ${x.toFixed(2)} ${yPos.toFixed(2)} Td (${escapePdfLiteral(text)}) Tj ET`
    );
  };

  const drawTextRight = (text, rightX, yPos, size = 10, isBold = false, rgb = '0.07 0.09 0.15') => {
    const w = estimatePdfTextWidth(text, size, isBold);
    drawText(text, rightX - w, yPos, size, isBold, rgb);
  };

  const drawRect = (x, yBottom, w, h, { fill, stroke, lineWidth = 0.6 } = {}) => {
    ops.push('q');
    if (lineWidth) ops.push(`${lineWidth} w`);
    if (fill) ops.push(`${fill} rg`);
    if (stroke) ops.push(`${stroke} RG`);
    const cmd = fill && stroke ? 'B' : fill ? 'f' : 'S';
    ops.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${cmd}`);
    ops.push('Q');
  };

  const drawLine = (x1, y1, x2, y2, stroke = '0.07 0.09 0.15', lineWidth = 1) => {
    ops.push(
      `q ${lineWidth} w ${stroke} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`
    );
  };

  const startPage = () => {
    ops = [];
    // Diagonal Watermark
    ops.push(
      `BT /F2 40 Tf 0.92 0.92 0.93 rg 0.819 0.574 -0.574 0.819 118 298 Tm (${escapePdfLiteral(
        SCHOOL_INFO.name
      )}) Tj ET`
    );
    y = PAGE_H - 42;
  };

  const COLS = [
    { label: 'Date', width: 72, align: 'left' },
    { label: 'Reference', width: 78, align: 'left' },
    { label: 'Description', width: 155, align: 'left' },
    { label: 'Billed', width: 70, align: 'right' },
    { label: 'Payment', width: 70, align: 'right' },
    { label: 'Balance', width: 70, align: 'right' },
  ];

  const drawTableHeader = () => {
    const headerH = 24;
    drawRect(MARGIN, y - headerH, CONTENT_W, headerH, {
      fill: '0.95 0.96 0.97',
      stroke: '0.80 0.83 0.86',
      lineWidth: 0.7,
    });

    let cx = MARGIN;
    COLS.forEach((col, idx) => {
      if (idx > 0) {
        drawLine(cx, y, cx, y - headerH, '0.82 0.84 0.87', 0.6);
      }
      if (col.align === 'right') {
        drawTextRight(col.label, cx + col.width - 6, y - 16, 8.5, true);
      } else {
        drawText(col.label, cx + 6, y - 16, 8.5, true);
      }
      cx += col.width;
    });

    y -= headerH;
  };

  // Page 1 Header Banner
  startPage();

  // School Badge
  drawRect(MARGIN, y - 44, 44, 44, { fill: '0.07 0.09 0.15' });
  const initW = estimatePdfTextWidth(initials, 13, true);
  drawText(initials, MARGIN + (44 - initW) / 2, y - 27, 13, true, '1 1 1');

  // School Details (Left)
  drawText(SCHOOL_INFO.name, MARGIN + 56, y - 14, 15, true);
  drawText(SCHOOL_INFO.tagline, MARGIN + 56, y - 28, 9, false, '0.35 0.39 0.45');
  drawText(
    `${SCHOOL_INFO.address} | ${SCHOOL_INFO.email}`,
    MARGIN + 56,
    y - 40,
    8.5,
    false,
    '0.35 0.39 0.45'
  );

  // Document Meta (Right)
  drawTextRight('FEE STATEMENT', PAGE_W - MARGIN, y - 13, 12, true);
  drawTextRight(`Term: ${activeTerm}`, PAGE_W - MARGIN, y - 26, 8.5, false, '0.25 0.29 0.35');
  drawTextRight(`Generated: ${generatedAt}`, PAGE_W - MARGIN, y - 37, 8, false, '0.35 0.39 0.45');
  drawTextRight(
    `Currency: ${feeAccount.currency || 'KES'}`,
    PAGE_W - MARGIN,
    y - 48,
    8,
    false,
    '0.35 0.39 0.45'
  );

  y -= 58;
  drawLine(MARGIN, y, PAGE_W - MARGIN, y, '0.07 0.09 0.15', 1.5);
  y -= 14;

  // Student Details Box
  const infoBoxH = 66;
  drawRect(MARGIN, y - infoBoxH, CONTENT_W, infoBoxH, {
    fill: '0.976 0.980 0.984',
    stroke: '0.898 0.906 0.922',
    lineWidth: 0.7,
  });

  const col1X = MARGIN + 12;
  const col2X = MARGIN + 270;
  drawText(`Student Name: ${student.full_name || '-'}`, col1X, y - 16, 9, true);
  drawText(`Admission No: ${student.admission_no || '-'}`, col2X, y - 16, 9, false);
  drawText(`Class / Grade: ${student.class_name || '-'}`, col1X, y - 31, 9, false);
  drawText(`Current Term: ${activeTerm}`, col2X, y - 31, 9, false);
  drawText(`Gender: ${student.gender || 'Not Specified'}`, col1X, y - 46, 9, false);
  drawText(`Guardian Phone: ${phone}`, col2X, y - 46, 9, false);
  drawText(`Student ID: ${student.id}`, col1X, y - 59, 7.5, false, '0.42 0.45 0.50');

  y -= infoBoxH + 14;

  // Summary Cards (3 across)
  const cardGap = 10;
  const cardW = (CONTENT_W - cardGap * 2) / 3;
  const cardH = 44;
  const summaryCards = [
    { label: 'TOTAL BILLED', value: formatKes(billed), color: '0.07 0.09 0.15' },
    { label: 'TOTAL PAID', value: formatKes(paid), color: '0.08 0.50 0.24' },
    {
      label: 'CURRENT BALANCE',
      value: formatKes(bal),
      color: bal > 0 ? '0.73 0.11 0.11' : '0.08 0.50 0.24',
    },
  ];

  summaryCards.forEach((card, idx) => {
    const cx = MARGIN + idx * (cardW + cardGap);
    drawRect(cx, y - cardH, cardW, cardH, {
      fill: '1 1 1',
      stroke: '0.82 0.84 0.87',
      lineWidth: 0.8,
    });
    drawText(card.label, cx + 10, y - 15, 7.5, true, '0.42 0.45 0.50');
    drawText(card.value, cx + 10, y - 33, 12, true, card.color);
  });

  y -= cardH + 18;

  // Table Title & Header
  drawText(`Transaction & Installment History (${activeTerm})`, MARGIN, y, 10, true);
  y -= 10;
  drawTableHeader();

  if (statementRows.length === 0) {
    const emptyH = 30;
    drawRect(MARGIN, y - emptyH, CONTENT_W, emptyH, {
      fill: '1 1 1',
      stroke: '0.85 0.87 0.89',
      lineWidth: 0.6,
    });
    const msg = 'No fee charges or payments recorded yet.';
    const msgW = estimatePdfTextWidth(msg, 9, false);
    drawText(msg, MARGIN + (CONTENT_W - msgW) / 2, y - 18, 9, false, '0.42 0.45 0.50');
    y -= emptyH;
  } else {
    statementRows.forEach((row) => {
      const dateStr = formatDateDisplay(row.transaction_date);
      const refLines = wrapPdfText(row.reference || '-', COLS[1].width - 12, 8.2, false);
      const descText =
        row.description ||
        (row.kind === 'charge' ? `${activeTerm} Fee Charge` : `${activeTerm} Fee Payment`);
      const descLines = wrapPdfText(descText, COLS[2].width - 12, 8.2, false);
      const chargeStr = row.kind === 'charge' ? formatKes(row.amountNum) : '-';
      const payStr = row.kind === 'payment' ? formatKes(row.amountNum) : '-';
      const balStr = formatKes(row.runningBalance);

      const lineCount = Math.max(refLines.length, descLines.length, 1);
      const rowH = Math.max(22, lineCount * 11 + 10);

      if (y - rowH < BOTTOM_LIMIT) {
        pages.push([...ops]);
        startPage();
        drawText(
          `${SCHOOL_INFO.name} - Fee Statement (${student.full_name || ''})`,
          MARGIN,
          y - 10,
          9.5,
          true,
          '0.35 0.39 0.45'
        );
        y -= 20;
        drawTableHeader();
      }

      drawRect(MARGIN, y - rowH, CONTENT_W, rowH, {
        fill: '1 1 1',
        stroke: '0.86 0.88 0.90',
        lineWidth: 0.5,
      });

      let cx = MARGIN;
      COLS.forEach((col, idx) => {
        if (idx > 0) {
          drawLine(cx, y, cx, y - rowH, '0.90 0.91 0.93', 0.5);
        }
        cx += col.width;
      });

      const baseTextY = y - 14;
      drawText(dateStr, MARGIN + 6, baseTextY, 8.2, false);

      refLines.forEach((line, i) => {
        drawText(line, MARGIN + COLS[0].width + 6, baseTextY - i * 11, 8.2, false);
      });

      descLines.forEach((line, i) => {
        drawText(
          line,
          MARGIN + COLS[0].width + COLS[1].width + 6,
          baseTextY - i * 11,
          8.2,
          false
        );
      });

      const xBilledRight = MARGIN + COLS[0].width + COLS[1].width + COLS[2].width + COLS[3].width - 6;
      const xPayRight = xBilledRight + COLS[4].width;
      const xBalRight = xPayRight + COLS[5].width;

      drawTextRight(chargeStr, xBilledRight, baseTextY, 8.2, false);
      drawTextRight(payStr, xPayRight, baseTextY, 8.2, false);
      drawTextRight(balStr, xBalRight, baseTextY, 8.2, true);

      y -= rowH;
    });
  }

  pages.push([...ops]);

  // Add footer to every page now that total page count is known
  const totalPages = pages.length;
  const pageStreams = pages.map((pageOps, index) => {
    const footerOps = [
      `q 0.6 w 0.88 0.89 0.91 RG ${MARGIN} 45 m ${PAGE_W - MARGIN} 45 l S Q`,
      `BT /F1 8 Tf 0.42 0.45 0.50 rg ${MARGIN} 31 Td (${escapePdfLiteral(
        `Official fee statement (${activeTerm}) - ${SCHOOL_INFO.name}`
      )}) Tj ET`,
    ];
    const pageLabel = `Page ${index + 1} of ${totalPages}`;
    const labelW = estimatePdfTextWidth(pageLabel, 8, false);
    footerOps.push(
      `BT /F1 8 Tf 0.42 0.45 0.50 rg ${(PAGE_W - MARGIN - labelW).toFixed(
        2
      )} 31 Td (${escapePdfLiteral(pageLabel)}) Tj ET`
    );
    return [...pageOps, ...footerOps].join('\n');
  });

  // Assemble PDF objects and exact byte offsets
  const encoder = new TextEncoder();
  const objects = [];
  const pageObjIds = [];

  // 1: Catalog, 2: Pages placeholder, 3: Helvetica, 4: Helvetica-Bold
  objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objects[3] =
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n';
  objects[4] =
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n';

  let nextId = 5;
  pageStreams.forEach((streamStr) => {
    const contentId = nextId++;
    const pageId = nextId++;
    const streamByteLen = encoder.encode(streamStr).length;

    objects[contentId] =
      `${contentId} 0 obj\n<< /Length ${streamByteLen} >>\nstream\n${streamStr}\nendstream\nendobj\n`;
    objects[pageId] =
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`;

    pageObjIds.push(pageId);
  });

  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds
    .map((id) => `${id} 0 R`)
    .join(' ')}] /Count ${pageObjIds.length} >>\nendobj\n`;

  let pdfStr = '%PDF-1.4\n';
  const offsets = [0];

  for (let id = 1; id < nextId; id += 1) {
    offsets[id] = encoder.encode(pdfStr).length;
    pdfStr += objects[id];
  }

  const xrefOffset = encoder.encode(pdfStr).length;
  pdfStr += `xref\n0 ${nextId}\n`;
  pdfStr += '0000000000 65535 f \n';
  for (let id = 1; id < nextId; id += 1) {
    pdfStr += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }

  pdfStr += `trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([encoder.encode(pdfStr)], { type: 'application/pdf' });
};

const StudentProfile = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [feeAccount, setFeeAccount] = useState(EMPTY_FEE_ACCOUNT);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    full_name: '',
    admission_no: '',
    class_name: '',
    gender: '',
    guardian_phone: '',
    email: '',
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const [currentTerm, setCurrentTerm] = useState('Term 1');
  const [feeAmount, setFeeAmount] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(todayIso);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');

  const syncFormFromStudent = (record) => {
    setFormData({
      full_name: record?.full_name || '',
      admission_no: record?.admission_no || '',
      class_name: record?.class_name || '',
      gender: record?.gender || '',
      guardian_phone: getGuardianPhone(record),
      email: record?.email || '',
    });
  };

  const fetchStudentAndFees = useCallback(async () => {
    setLoading(true);
    try {
      const [
        { data: studentData, error: studentError },
        { data: feeData, error: feeError },
        { data: txData, error: txError },
      ] = await Promise.all([
        supabase
          .from('academy_users')
          .select('*')
          .eq('id', studentId)
          .eq('role', 'student')
          .single(),
        supabase
          .from('academy_fee_accounts')
          .select('*')
          .eq('student_id', studentId)
          .maybeSingle(),
        supabase
          .from('academy_fee_transactions')
          .select('*')
          .eq('student_id', studentId)
          .order('transaction_date', { ascending: true })
          .order('created_at', { ascending: true }),
      ]);

      if (studentError || !studentData) {
        toast.error('Failed to fetch student details.');
        navigate('/academy/admin/admissions', { replace: true });
        return;
      }

      if (feeError) {
        toast.error(`Failed to fetch fee account: ${feeError.message}`);
      }

      if (txError) {
        toast.error(`Failed to fetch transactions: ${txError.message}`);
      }

      setStudent(studentData);
      syncFormFromStudent(studentData);

      const billed = Number(feeData?.total_billed || 0);
      const paid = Number(feeData?.total_paid || 0);
      const termValue = feeData?.current_term || 'Term 1';

      setCurrentTerm(termValue);
      setFeeAccount({
        ...EMPTY_FEE_ACCOUNT,
        ...feeData,
        student_id: studentId,
        current_term: termValue,
        total_billed: billed,
        total_paid: paid,
        balance: feeData?.balance != null ? Number(feeData.balance) : billed - paid,
      });

      setTransactions(txData || []);
    } finally {
      setLoading(false);
    }
  }, [studentId, navigate]);

  useEffect(() => {
    fetchStudentAndFees();
  }, [fetchStudentAndFees]);

  useEffect(() => {
    const anyModalOpen = isFeeModalOpen || isDeleteModalOpen;
    if (!anyModalOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFeeModalOpen(false);
        setIsDeleteModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFeeModalOpen, isDeleteModalOpen]);

  const statementRows = useMemo(() => {
    let runningBalance = 0;
    return transactions.map((tx) => {
      const amt = Number(tx.amount || 0);
      const kind = classifyTransaction(tx);
      if (kind === 'charge') {
        runningBalance += amt;
      } else {
        runningBalance -= amt;
      }

      return {
        ...tx,
        kind,
        amountNum: amt,
        runningBalance,
      };
    });
  }, [transactions]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateDetails = async (e) => {
    e.preventDefault();
    if (!formData.full_name.trim()) {
      toast.error('Student full name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const updates = {
        full_name: formData.full_name.trim(),
        admission_no: formData.admission_no.trim() || null,
        class_name: formData.class_name.trim() || null,
        gender: formData.gender || null,
        guardian_phone: formData.guardian_phone.trim() || null,
        email: formData.email.trim() || null,
      };

      const { data, error } = await supabase
        .from('academy_users')
        .update(updates)
        .eq('id', studentId)
        .select()
        .single();

      if (error) {
        toast.error(`Failed to update: ${error.message}`);
        return;
      }

      setStudent(data);
      syncFormFromStudent(data);
      setIsEditing(false);
      toast.success('Student details updated.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeeUpdate = async (e) => {
    e.preventDefault();
    const addedFees = parseFloat(feeAmount) || 0;
    const addedPayments = parseFloat(paymentAmount) || 0;
    const selectedTerm = currentTerm || feeAccount.current_term || 'Term 1';
    const termChanged = selectedTerm !== (feeAccount.current_term || 'Term 1');

    if (addedFees < 0 || addedPayments < 0) {
      toast.error('Amounts cannot be negative.');
      return;
    }

    if (addedFees === 0 && addedPayments === 0 && !termChanged) {
      toast.error('Enter a fee charge/payment amount or change the current term.');
      return;
    }

    setSubmitting(true);
    try {
      const nextBilled = Math.max(0, Number(feeAccount.total_billed || 0) + addedFees);
      const nextPaid = Math.max(0, Number(feeAccount.total_paid || 0) + addedPayments);
      const txDate = transactionDate || new Date().toISOString().slice(0, 10);
      const cleanRef = reference.trim() || null;
      const customDesc = description.trim();

      // balance is a GENERATED ALWAYS AS (total_billed - total_paid) column in Postgres
      const { data: updatedAccount, error: accountError } = await supabase
        .from('academy_fee_accounts')
        .upsert(
          {
            student_id: studentId,
            currency: feeAccount.currency || 'KES',
            current_term: selectedTerm,
            total_billed: nextBilled,
            total_paid: nextPaid,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'student_id' }
        )
        .select('*')
        .single();

      if (accountError) {
        console.error('Fee account upsert error:', accountError);
        toast.error(`Fee update failed: ${accountError.message}`);
        return;
      }

      const transactionsToInsert = [];
      if (addedFees > 0) {
        transactionsToInsert.push({
          fee_account_id: updatedAccount.id,
          student_id: studentId,
          transaction_date: txDate,
          reference: addedPayments === 0 ? cleanRef : null,
          description: customDesc || `${selectedTerm} Fee Charge`,
          amount: addedFees,
        });
      }
      if (addedPayments > 0) {
        transactionsToInsert.push({
          fee_account_id: updatedAccount.id,
          student_id: studentId,
          transaction_date: txDate,
          reference: cleanRef,
          description: customDesc || `${selectedTerm} Fee Payment`,
          amount: addedPayments,
        });
      }

      let insertedRows = [];
      if (transactionsToInsert.length > 0) {
        const { data: txInserted, error: txError } = await supabase
          .from('academy_fee_transactions')
          .insert(transactionsToInsert)
          .select('*');

        if (txError) {
          console.error('Fee transaction insert error:', txError);
          toast.error(
            `Account updated, but transaction log failed: ${txError.message}`
          );
        } else {
          insertedRows = txInserted || [];
        }
      }

      setFeeAccount({
        ...updatedAccount,
        current_term: updatedAccount.current_term || selectedTerm,
        balance:
          updatedAccount.balance != null
            ? Number(updatedAccount.balance)
            : nextBilled - nextPaid,
      });

      if (insertedRows.length > 0) {
        setTransactions((prev) =>
          [...prev, ...insertedRows].sort((a, b) => {
            const dCmp = String(a.transaction_date).localeCompare(
              String(b.transaction_date)
            );
            if (dCmp !== 0) return dCmp;
            return String(a.created_at || '').localeCompare(
              String(b.created_at || '')
            );
          })
        );
      }

      setIsFeeModalOpen(false);
      setFeeAmount('');
      setPaymentAmount('');
      setTransactionDate(new Date().toISOString().slice(0, 10));
      setReference('');
      setDescription('');
      toast.success('Financials and term updated.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildStatementHtml = () => {
    const billed = Number(feeAccount.total_billed || 0);
    const paid = Number(feeAccount.total_paid || 0);
    const bal =
      feeAccount.balance != null ? Number(feeAccount.balance) : billed - paid;
    const activeTerm = feeAccount.current_term || currentTerm || 'Term 1';
    const generatedAt = new Date().toLocaleString('en-KE');
    const phone = getGuardianPhone(student) || '-';

    const rowsHtml =
      statementRows.length > 0
        ? statementRows
            .map(
              (row) => `
              <tr>
                <td>${escapeHtml(formatDateDisplay(row.transaction_date))}</td>
                <td>${escapeHtml(row.reference || '-')}</td>
                <td>${escapeHtml(row.description || (row.kind === 'charge' ? `${activeTerm} Fee Charge` : `${activeTerm} Fee Payment`))}</td>
                <td class="num">${row.kind === 'charge' ? escapeHtml(formatKes(row.amountNum)) : '-'}</td>
                <td class="num">${row.kind === 'payment' ? escapeHtml(formatKes(row.amountNum)) : '-'}</td>
                <td class="num bold">${escapeHtml(formatKes(row.runningBalance))}</td>
              </tr>`
            )
            .join('')
        : `
          <tr>
            <td colspan="6" class="empty-row">No transactions recorded yet.</td>
          </tr>`;

    const logoBlock = SCHOOL_INFO.logoUrl
      ? `<img src="${escapeHtml(SCHOOL_INFO.logoUrl)}" alt="${escapeHtml(SCHOOL_INFO.name)} Logo" class="school-logo" onerror="this.style.display='none'" />`
      : `<div class="logo-badge">${escapeHtml(
          SCHOOL_INFO.name
            .split(' ')
            .map((w) => w[0])
            .join('')
            .slice(0, 3)
        )}</div>`;

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Fee Statement - ${escapeHtml(student.full_name)} (${escapeHtml(activeTerm)})</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #111827;
      margin: 0;
      padding: 32px;
      background: #ffffff;
      position: relative;
      overflow-x: hidden;
    }
    .watermark {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-32deg);
      font-size: 4.5rem;
      font-weight: 800;
      color: rgba(15, 23, 42, 0.05);
      letter-spacing: 0.08em;
      white-space: nowrap;
      pointer-events: none;
      user-select: none;
      z-index: 0;
    }
    .sheet {
      position: relative;
      z-index: 1;
      max-width: 900px;
      margin: 0 auto;
    }
    .top-banner {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111827;
      padding-bottom: 16px;
      margin-bottom: 20px;
      gap: 16px;
    }
    .brand-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .school-logo {
      width: 58px;
      height: 58px;
      object-fit: contain;
      border-radius: 8px;
      border: 1px solid #e5e7eb;
      padding: 4px;
      background: #fff;
    }
    .logo-badge {
      width: 56px;
      height: 56px;
      border-radius: 10px;
      background: #111827;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 1.1rem;
      flex-shrink: 0;
    }
    .school-name {
      margin: 0;
      font-size: 1.45rem;
      font-weight: 700;
    }
    .school-meta {
      margin: 4px 0 0;
      font-size: 0.85rem;
      color: #4b5563;
      line-height: 1.4;
    }
    .doc-meta {
      text-align: right;
      font-size: 0.85rem;
      color: #374151;
    }
    .doc-title {
      margin: 0 0 6px;
      font-size: 1.15rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #111827;
    }
    .student-box {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 24px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 14px 18px;
      margin-bottom: 20px;
      font-size: 0.9rem;
    }
    .student-box div strong {
      color: #374151;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 22px;
    }
    .summary-card {
      border: 1px solid #d1d5db;
      border-radius: 8px;
      padding: 12px 14px;
      background: #ffffff;
    }
    .summary-card span {
      display: block;
      font-size: 0.78rem;
      color: #6b7280;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .summary-card strong {
      font-size: 1.15rem;
      color: #111827;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.88rem;
      background: #ffffff;
    }
    th, td {
      border: 1px solid #d1d5db;
      padding: 9px 10px;
      text-align: left;
    }
    th {
      background: #f3f4f6;
      font-weight: 600;
      color: #111827;
    }
    .num {
      text-align: right;
      white-space: nowrap;
    }
    .bold {
      font-weight: 700;
    }
    .empty-row {
      text-align: center;
      color: #6b7280;
      padding: 20px;
    }
    .footer-note {
      margin-top: 22px;
      padding-top: 12px;
      border-top: 1px solid #e5e7eb;
      font-size: 0.78rem;
      color: #6b7280;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    @media print {
      body { padding: 12px; }
      .watermark { position: fixed; }
    }
  </style>
</head>
<body>
  <div class="watermark">${escapeHtml(SCHOOL_INFO.name)}</div>
  <div class="sheet">
    <div class="top-banner">
      <div class="brand-left">
        ${logoBlock}
        <div>
          <h1 class="school-name">${escapeHtml(SCHOOL_INFO.name)}</h1>
          <p class="school-meta">
            ${escapeHtml(SCHOOL_INFO.tagline)}<br />
            ${escapeHtml(SCHOOL_INFO.address)} &bull; ${escapeHtml(SCHOOL_INFO.email)}
          </p>
        </div>
      </div>
      <div class="doc-meta">
        <p class="doc-title">Fee Statement</p>
        <div><strong>Current Term:</strong> ${escapeHtml(activeTerm)}</div>
        <div><strong>Generated:</strong> ${escapeHtml(generatedAt)}</div>
        <div><strong>Currency:</strong> ${escapeHtml(feeAccount.currency || 'KES')}</div>
      </div>
    </div>

    <div class="student-box">
      <div><strong>Student Name:</strong> ${escapeHtml(student.full_name)}</div>
      <div><strong>Admission No:</strong> ${escapeHtml(student.admission_no || '-')}</div>
      <div><strong>Class / Grade:</strong> ${escapeHtml(student.class_name || '-')}</div>
      <div><strong>Current Term:</strong> ${escapeHtml(activeTerm)}</div>
      <div><strong>Gender:</strong> ${escapeHtml(student.gender || 'Not Specified')}</div>
      <div><strong>Guardian Phone:</strong> ${escapeHtml(phone)}</div>
      <div><strong>Student ID:</strong> ${escapeHtml(student.id)}</div>
    </div>

    <div class="summary-grid">
      <div class="summary-card">
        <span>Total Billed</span>
        <strong>${escapeHtml(formatKes(billed))}</strong>
      </div>
      <div class="summary-card">
        <span>Total Paid</span>
        <strong>${escapeHtml(formatKes(paid))}</strong>
      </div>
      <div class="summary-card">
        <span>Current Balance</span>
        <strong>${escapeHtml(formatKes(bal))}</strong>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Reference</th>
          <th>Description</th>
          <th class="num">Billed / Charge</th>
          <th class="num">Payment</th>
          <th class="num">Balance</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="footer-note">
      <span>Official fee statement (${escapeHtml(activeTerm)}) from ${escapeHtml(SCHOOL_INFO.name)}</span>
      <span>Watermark: ${escapeHtml(SCHOOL_INFO.name)}</span>
    </div>
  </div>
</body>
</html>`;
  };

  const handleDownloadStatementPdf = () => {
    if (!student) return;
    const activeTerm = feeAccount.current_term || currentTerm || 'Term 1';
    const pdfBlob = buildStatementPdfBlob({
      student,
      feeAccount,
      statementRows,
      activeTerm,
    });

    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    const safeAdm = (student.admission_no || student.id || 'student').replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );
    const safeTerm = String(activeTerm)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');

    link.href = url;
    link.download = `fee-statement-${safeAdm}-${safeTerm}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Fee statement PDF downloaded.');
  };

  const handlePrintStatement = () => {
    if (!student) return;
    const html = buildStatementHtml();
    const printWin = window.open('', '_blank', 'width=960,height=720');
    if (!printWin) {
      window.print();
      return;
    }
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  const handleDeleteStudent = async () => {
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('academy_users')
        .delete()
        .eq('id', studentId);

      if (error) {
        toast.error(`Deletion failed: ${error.message}`);
        setSubmitting(false);
        return;
      }

      toast.success('Student has been deleted.');
      navigate('/academy/admin/admissions', { replace: true });
    } catch {
      setSubmitting(false);
    }
  };

  const renderContent = () => {
    if (loading && !student) {
      return (
        <div className={styles.container}>
          <div className={styles.inner}>
            <Skeleton />
          </div>
        </div>
      );
    }

    if (!student) {
      return (
        <div className={styles.container}>
          <div className={styles.emptyState}>Student not found.</div>
        </div>
      );
    }

    const totalBilled = Number(feeAccount.total_billed || 0);
    const totalPaid = Number(feeAccount.total_paid || 0);
    const balance =
      feeAccount.balance != null ? Number(feeAccount.balance) : totalBilled - totalPaid;
    const activeTerm = feeAccount.current_term || currentTerm || 'Term 1';
    const isActive = student.is_active !== false;
    const guardianPhone = getGuardianPhone(student);

    return (
      <div className={styles.container}>
        <div className={styles.inner}>
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className={styles.backButton}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <h2>Student Profile</h2>
            </div>
          </div>

          <div className={styles.profileCard}>
            {isEditing ? (
              <form onSubmit={handleUpdateDetails}>
                <div className={styles.profileHeader}>
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <input
                      type="text"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleFormChange}
                      className={styles.editInput}
                      placeholder="Student full name"
                      required
                    />
                  </div>
                </div>

                <div className={styles.profileBody}>
                  <div className={styles.detailRow}>
                    <label htmlFor="admission_no">
                      <strong>Admission No</strong>
                    </label>
                    <input
                      id="admission_no"
                      type="text"
                      name="admission_no"
                      value={formData.admission_no}
                      onChange={handleFormChange}
                    />
                  </div>

                  <div className={styles.detailRow}>
                    <label htmlFor="class_name">
                      <strong>Class / Grade</strong>
                    </label>
                    <input
                      id="class_name"
                      type="text"
                      name="class_name"
                      value={formData.class_name}
                      onChange={handleFormChange}
                    />
                  </div>

                  <div className={styles.detailRow}>
                    <label htmlFor="gender">
                      <strong>Gender</strong>
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleFormChange}
                    >
                      <option value="">Select Gender</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.detailRow}>
                    <label htmlFor="guardian_phone">
                      <strong>Guardian Phone</strong>
                    </label>
                    <input
                      id="guardian_phone"
                      type="text"
                      name="guardian_phone"
                      value={formData.guardian_phone}
                      onChange={handleFormChange}
                    />
                  </div>

                  <div className={styles.detailRow}>
                    <label htmlFor="email">
                      <strong>Email</strong>
                    </label>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleFormChange}
                    />
                  </div>
                </div>

                <div className={styles.formActions}>
                  <button
                    type="submit"
                    className={styles.saveBtn}
                    disabled={submitting}
                  >
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    disabled={submitting}
                    onClick={() => {
                      syncFormFromStudent(student);
                      setIsEditing(false);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className={styles.profileHeader}>
                  <div>
                    <h3>{student.full_name}</h3>
                    <p>Admission No: {student.admission_no || '—'}</p>
                  </div>
                  <span
                    className={`${styles.statusPill} ${
                      isActive ? styles.statusActive : styles.statusInactive
                    }`}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className={styles.profileBody}>
                  <div className={styles.detailRow}>
                    <strong>Class / Grade</strong>
                    <span>{student.class_name || '—'}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <strong>Current Term</strong>
                    <span>{activeTerm}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <strong>Gender</strong>
                    <span>{student.gender || 'Not Specified'}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <strong>Guardian Phone</strong>
                    <span>{guardianPhone || 'Not Provided'}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <strong>Email</strong>
                    <span>{student.email || 'Not Provided'}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <strong>Role</strong>
                    <span>Student</span>
                  </div>
                </div>

                <div className={styles.financeSection}>
                  <h4>Financials ({activeTerm})</h4>
                  <div className={styles.financeGrid}>
                    <div className={styles.financeItem}>
                      <span>Total Billed</span>
                      <strong>{formatKes(totalBilled)}</strong>
                    </div>
                    <div className={styles.financeItem}>
                      <span>Total Paid</span>
                      <strong>{formatKes(totalPaid)}</strong>
                    </div>
                    <div
                      className={`${styles.financeItem} ${
                        balance > 0 ? styles.balanceDue : styles.balanceOk
                      }`}
                    >
                      <span>Balance</span>
                      <strong>{formatKes(balance)}</strong>
                    </div>
                  </div>
                </div>

                <div className={styles.financeSection}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      marginBottom: '12px',
                    }}
                  >
                    <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FileText size={16} /> Fee Statement &amp; Installment History ({activeTerm})
                    </h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={handlePrintStatement}
                      >
                        <Printer size={15} /> Print Statement
                      </button>
                      <button
                        type="button"
                        className={styles.actionButton}
                        onClick={handleDownloadStatementPdf}
                      >
                        <Download size={15} /> Download PDF
                      </button>
                    </div>
                  </div>

                  {statementRows.length === 0 ? (
                    <p style={{ color: '#6b7280', fontSize: '0.9rem', margin: 0 }}>
                      No fee charges or installment payments recorded yet.
                    </p>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table
                        style={{
                          width: '100%',
                          borderCollapse: 'collapse',
                          fontSize: '0.88rem',
                        }}
                      >
                        <thead>
                          <tr>
                            <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #e5e7eb' }}>
                              Date
                            </th>
                            <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #e5e7eb' }}>
                              Description / Ref
                            </th>
                            <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid #e5e7eb' }}>
                              Charge
                            </th>
                            <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid #e5e7eb' }}>
                              Paid
                            </th>
                            <th style={{ textAlign: 'right', padding: '8px', borderBottom: '1px solid #e5e7eb' }}>
                              Balance (as of date)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {statementRows.map((row) => (
                            <tr key={row.id}>
                              <td style={{ padding: '8px', borderBottom: '1px solid #f3f4f6', whiteSpace: 'nowrap' }}>
                                {formatDateDisplay(row.transaction_date)}
                              </td>
                              <td style={{ padding: '8px', borderBottom: '1px solid #f3f4f6' }}>
                                <div>{row.description || (row.kind === 'charge' ? `${activeTerm} Fee Charge` : `${activeTerm} Fee Payment`)}</div>
                                {row.reference && (
                                  <small style={{ color: '#6b7280' }}>Ref: {row.reference}</small>
                                )}
                              </td>
                              <td style={{ padding: '8px', borderBottom: '1px solid #f3f4f6', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                {row.kind === 'charge' ? formatKes(row.amountNum) : '—'}
                              </td>
                              <td style={{ padding: '8px', borderBottom: '1px solid #f3f4f6', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                {row.kind === 'payment' ? formatKes(row.amountNum) : '—'}
                              </td>
                              <td style={{ padding: '8px', borderBottom: '1px solid #f3f4f6', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {formatKes(row.runningBalance)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.actionButton}
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit2 size={16} /> Edit Details
                  </button>
                  <button
                    type="button"
                    className={`${styles.actionButton} ${styles.feesButton}`}
                    onClick={() => {
                      setCurrentTerm(activeTerm);
                      setTransactionDate(new Date().toISOString().slice(0, 10));
                      setIsFeeModalOpen(true);
                    }}
                  >
                    <DollarSign size={16} /> Manage Fees
                  </button>
                  <button
                    type="button"
                    className={`${styles.actionButton} ${styles.deleteButton}`}
                    onClick={() => setIsDeleteModalOpen(true)}
                  >
                    <Trash2 size={16} /> Delete Student
                  </button>
                </div>
              </>
            )}
          </div>

          {isFeeModalOpen && (
            <div
              className={styles.modalBackdrop}
              onClick={() => !submitting && setIsFeeModalOpen(false)}
            >
              <div
                className={styles.modalContent}
                role="dialog"
                aria-modal="true"
                aria-label="Manage Fees"
                onClick={(e) => e.stopPropagation()}
              >
                <div className={styles.modalHeader}>
                  <h2>Manage Fees: {student.full_name}</h2>
                  <button
                    type="button"
                    onClick={() => setIsFeeModalOpen(false)}
                    aria-label="Close fee modal"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleFeeUpdate}>
                  <div className={styles.field}>
                    <label htmlFor="currentTermSelect">Current Term</label>
                    <select
                      id="currentTermSelect"
                      value={currentTerm}
                      onChange={(e) => setCurrentTerm(e.target.value)}
                    >
                      {TERM_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="transactionDate">Transaction Date</label>
                    <input
                      id="transactionDate"
                      type="date"
                      value={transactionDate}
                      onChange={(e) => setTransactionDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="feeAmount">Add New Term Fees (KES)</label>
                    <input
                      id="feeAmount"
                      type="number"
                      min="0"
                      step="any"
                      value={feeAmount}
                      onChange={(e) => setFeeAmount(e.target.value)}
                      placeholder="e.g., 10000"
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="paymentAmount">Record New Payment / Installment (KES)</label>
                    <input
                      id="paymentAmount"
                      type="number"
                      min="0"
                      step="any"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="e.g., 4000"
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="txDescription">Description (Optional)</label>
                    <input
                      id="txDescription"
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={`e.g., ${currentTerm} Fee or Installment 1`}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="txReference">Receipt / Reference No. (Optional)</label>
                    <input
                      id="txReference"
                      type="text"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="e.g., MPESA-QWE123"
                    />
                  </div>

                  <div className={styles.formBtns}>
                    <button
                      type="submit"
                      className={styles.primaryBtn}
                      disabled={submitting}
                    >
                      {submitting ? 'Updating...' : 'Update Fees'}
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      disabled={submitting}
                      onClick={() => setIsFeeModalOpen(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isDeleteModalOpen && (
            <div
              className={styles.modalBackdrop}
              onClick={() => !submitting && setIsDeleteModalOpen(false)}
            >
              <div
                className={styles.modalContent}
                role="dialog"
                aria-modal="true"
                aria-label="Confirm Deletion"
                onClick={(e) => e.stopPropagation()}
              >
                <div className={styles.modalHeader}>
                  <h2>Confirm Deletion</h2>
                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(false)}
                    aria-label="Close delete modal"
                  >
                    <X size={18} />
                  </button>
                </div>

                <p className={styles.modalWarning}>
                  Are you sure you want to delete <strong>{student.full_name}</strong>?
                  This action cannot be undone.
                </p>

                <div className={styles.formBtns}>
                  <button
                    type="button"
                    className={styles.dangerConfirm}
                    disabled={submitting}
                    onClick={handleDeleteStudent}
                  >
                    {submitting ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={submitting}
                    onClick={() => setIsDeleteModalOpen(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={adminStyles.adminLayout}>
      <AdminNavbar />
      <main className={adminStyles.adminContent}>
        {renderContent()}
      </main>
    </div>
  );
};

export default StudentProfile;