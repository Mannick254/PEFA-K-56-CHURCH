import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import styles from '../../styles/academy/SP.module.css';

const formatCurrency = (amount, currency = 'KES') => {
  const num = Number(amount);
  if (Number.isNaN(num)) return '—';
  try {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `${currency} ${num.toLocaleString()}`;
  }
};

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('academyUser') || 'null');
  } catch {
    return null;
  }
};

const getStatusBadgeClass = (status) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'present' || normalized === 'paid') {
    return `${styles.badge} ${styles.badgeSuccess}`;
  }
  if (normalized === 'late' || normalized === 'partial') {
    return `${styles.badge} ${styles.badgeWarning}`;
  }
  if (normalized === 'absent' || normalized === 'overdue') {
    return `${styles.badge} ${styles.badgeDanger}`;
  }
  return `${styles.badge} ${styles.badgeNeutral}`;
};

const StudentPortal = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(readStoredUser);
  const [activeTab, setActiveTab] = useState('overview');
  const [results, setResults] = useState([]);
  const [fees, setFees] = useState({
    currency: 'KES',
    totalBilled: 0,
    totalPaid: 0,
    balance: 0,
    transactions: [],
  });
  const [attendance, setAttendance] = useState({
    presentRate: null,
    records: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    navigate('/academy/login', { replace: true });
  }, [navigate]);

  const authFetch = useCallback(
    async (url, token) => {
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        await handleLogout();
        throw new Error('Session expired. Please sign in again.');
      }

      if (res.status === 404) {
        return null;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Unable to load student records.');
      }
      return data;
    },
    [handleLogout]
  );

  useEffect(() => {
    const token = localStorage.getItem('academyToken');
    const storedUser = readStoredUser();

    if (!token || !storedUser) {
      navigate('/academy/login', { replace: true });
      return;
    }

    if (storedUser.role && storedUser.role !== 'student') {
      setError('Access restricted to student accounts.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');

      try {
        const [profileData, resultsData, feesData, attendanceData] =
          await Promise.all([
            authFetch('/api/academy/student/profile', token).catch(() => null),
            authFetch('/api/academy/student/results', token).catch(() => null),
            authFetch('/api/academy/student/fees', token).catch(() => null),
            authFetch('/api/academy/student/attendance', token).catch(() => null),
          ]);

        if (cancelled) return;

        let resolvedUser = profileData?.user || storedUser;

        if (!profileData?.user && storedUser.id) {
          const { data: dbProfile } = await supabase
            .from('academy_users')
            .select(
              'id, role, full_name, email, admission_no, class_name, guardian_phone, parent_email, is_active'
            )
            .eq('id', storedUser.id)
            .maybeSingle();

          if (!cancelled && dbProfile) {
            resolvedUser = {
              ...storedUser,
              id: dbProfile.id,
              role: dbProfile.role || storedUser.role || 'student',
              fullName: dbProfile.full_name || storedUser.fullName || '',
              email: dbProfile.email || storedUser.email || '',
              admissionNo: dbProfile.admission_no ?? storedUser.admissionNo ?? null,
              className: dbProfile.class_name ?? storedUser.className ?? null,
              guardianPhone:
                dbProfile.guardian_phone ?? storedUser.guardianPhone ?? null,
            };
          }
        }

        if (cancelled) return;

        setUser(resolvedUser);
        localStorage.setItem('academyUser', JSON.stringify(resolvedUser));

        const resultRows = Array.isArray(resultsData)
          ? resultsData
          : resultsData?.results || [];
        setResults(resultRows);

        if (feesData) {
          setFees({
            currency: feesData.currency || 'KES',
            totalBilled: feesData.totalBilled ?? 0,
            totalPaid: feesData.totalPaid ?? 0,
            balance: feesData.balance ?? 0,
            transactions: Array.isArray(feesData.transactions)
              ? feesData.transactions
              : [],
          });
        }

        if (attendanceData) {
          const rows = Array.isArray(attendanceData)
            ? attendanceData
            : attendanceData?.records || [];
          const presentCount = rows.filter(
            (r) => String(r.status || '').toLowerCase() === 'present'
          ).length;
          const computedRate =
            attendanceData.presentRate ??
            (rows.length > 0
              ? Math.round((presentCount / rows.length) * 100)
              : null);

          setAttendance({
            presentRate: computedRate,
            records: rows,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load student portal.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate, authFetch]);

  const averageScore =
    results.length > 0
      ? (
          results.reduce((acc, row) => {
            const max = Number(row.maxScore) || 100;
            const pct = (Number(row.score || 0) / max) * 100;
            return acc + pct;
          }, 0) / results.length
        ).toFixed(1)
      : null;

  if (loading) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.container}>
          <div className={styles.card}>
            <p className={styles.loadingText}>Loading student portal...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <Link to="/academy" className={styles.backLink}>
              &larr; Academy Home
            </Link>
            <h1>Student Portal</h1>
            <p className={styles.subtitle}>
              {user?.fullName || user?.name || 'Student'}
              {user?.admissionNo || user?.identifier
                ? ` · Admission No: ${user.admissionNo || user.identifier}`
                : ''}
              {user?.className ? ` · Class: ${user.className}` : ''}
            </p>
          </div>
          <div className={styles.headerActions}>
            <Link to="/academy/student/profile" className={styles.actionBtn}>
              My Profile
            </Link>
            <button
              type="button"
              className={styles.signOutBtn}
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </header>

        {error && (
          <div className={styles.alertError} role="alert">
            {error}
          </div>
        )}

        <div className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Average Score</span>
            <strong
              className={`${styles.summaryValue} ${styles.summaryValueAccent}`}
            >
              {averageScore !== null ? `${averageScore}%` : '—'}
            </strong>
          </div>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Fee Balance</span>
            <strong className={styles.summaryValue}>
              {formatCurrency(fees.balance, fees.currency)}
            </strong>
          </div>
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Attendance Rate</span>
            <strong className={styles.summaryValue}>
              {attendance.presentRate !== null
                ? `${attendance.presentRate}%`
                : '—'}
            </strong>
          </div>
        </div>

        <nav className={styles.tabs} aria-label="Student Portal Sections">
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === 'overview' ? styles.tabBtnActive : ''
            }`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === 'results' ? styles.tabBtnActive : ''
            }`}
            onClick={() => setActiveTab('results')}
          >
            Exam Results ({results.length})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === 'fees' ? styles.tabBtnActive : ''
            }`}
            onClick={() => setActiveTab('fees')}
          >
            Fee Statement
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === 'attendance' ? styles.tabBtnActive : ''
            }`}
            onClick={() => setActiveTab('attendance')}
          >
            Attendance
          </button>
        </nav>

        {activeTab === 'overview' && (
          <section className={styles.card}>
            <h2>Academic &amp; Account Summary</h2>
            <dl className={styles.detailsList}>
              <div className={styles.detailItem}>
                <dt>Student Name</dt>
                <dd>{user?.fullName || user?.name || '—'}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Admission Number</dt>
                <dd>{user?.admissionNo || user?.identifier || '—'}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Class / Grade</dt>
                <dd>{user?.className || user?.stream || '—'}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Guardian Phone</dt>
                <dd>{user?.guardianPhone || '—'}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Total Fees Billed</dt>
                <dd>{formatCurrency(fees.totalBilled, fees.currency)}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Total Paid</dt>
                <dd>{formatCurrency(fees.totalPaid, fees.currency)}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt>Outstanding Balance</dt>
                <dd>{formatCurrency(fees.balance, fees.currency)}</dd>
              </div>
            </dl>
          </section>
        )}

        {activeTab === 'results' && (
          <section className={styles.card}>
            <h2>Exam Results</h2>
            {results.length === 0 ? (
              <p className={styles.emptyState}>No exam results published yet.</p>
            ) : (
              <div className={styles.tableResponsive}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Term</th>
                      <th>Score</th>
                      <th>Grade</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((row) => (
                      <tr key={row.id || `${row.subject}-${row.term}`}>
                        <td>{row.subject}</td>
                        <td>{row.term || '—'}</td>
                        <td>
                          {row.score} / {row.maxScore ?? 100}
                        </td>
                        <td>
                          {row.grade ? (
                            <span className={getStatusBadgeClass(row.grade)}>
                              {row.grade}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{row.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'fees' && (
          <section className={styles.card}>
            <h2>Fee Statement</h2>
            <div className={styles.feeBreakdown}>
              <div className={styles.feeStat}>
                <span>Billed</span>
                <strong>{formatCurrency(fees.totalBilled, fees.currency)}</strong>
              </div>
              <div className={styles.feeStat}>
                <span>Paid</span>
                <strong>{formatCurrency(fees.totalPaid, fees.currency)}</strong>
              </div>
              <div className={styles.feeStat}>
                <span>Balance</span>
                <strong>{formatCurrency(fees.balance, fees.currency)}</strong>
              </div>
            </div>

            <h3>Payment History</h3>
            {fees.transactions.length === 0 ? (
              <p className={styles.emptyState}>
                No fee transactions recorded yet.
              </p>
            ) : (
              <div className={styles.tableResponsive}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Reference</th>
                      <th>Description</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fees.transactions.map((tx) => (
                      <tr key={tx.id || tx.reference}>
                        <td>{tx.date || '—'}</td>
                        <td>{tx.reference || '—'}</td>
                        <td>{tx.description || 'Fee Payment'}</td>
                        <td>{formatCurrency(tx.amount, fees.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'attendance' && (
          <section className={styles.card}>
            <h2>Attendance Log</h2>
            {attendance.records.length === 0 ? (
              <p className={styles.emptyState}>
                No attendance records available yet.
              </p>
            ) : (
              <div className={styles.tableResponsive}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Class / Subject</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.records.map((rec) => (
                      <tr key={rec.id || `${rec.date}-${rec.subject || ''}`}>
                        <td>{rec.date}</td>
                        <td>{rec.className || rec.subject || 'General'}</td>
                        <td>
                          <span className={getStatusBadgeClass(rec.status)}>
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default StudentPortal;