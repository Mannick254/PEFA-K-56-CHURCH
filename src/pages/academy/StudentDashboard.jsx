import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';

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

const StudentPortal = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('academyUser') || 'null');
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'results' | 'fees' | 'attendance'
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

  const token = localStorage.getItem('academyToken');

  const handleLogout = useCallback(() => {
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    navigate('/academy/login', { replace: true });
  }, [navigate]);

  const authFetch = useCallback(
    async (url) => {
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        handleLogout();
        throw new Error('Session expired. Please sign in again.');
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Unable to load student records.');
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

    if (user.role && user.role !== 'student') {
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
            authFetch('/api/academy/student/profile').catch(() => null),
            authFetch('/api/academy/student/results').catch(() => ({ results: [] })),
            authFetch('/api/academy/student/fees').catch(() => null),
            authFetch('/api/academy/student/attendance').catch(() => null),
          ]);

        if (cancelled) return;

        if (profileData?.user) {
          setUser(profileData.user);
          localStorage.setItem('academyUser', JSON.stringify(profileData.user));
        }

        const resultRows = Array.isArray(resultsData)
          ? resultsData
          : resultsData.results || [];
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
            : attendanceData.records || [];
          const presentCount = rows.filter((r) => r.status === 'present').length;
          const computedRate =
            attendanceData.presentRate ??
            (rows.length > 0 ? Math.round((presentCount / rows.length) * 100) : null);

          setAttendance({
            presentRate: computedRate,
            records: rows,
          });
        }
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
      <div className="academy-portal-wrapper">
        <div className="academy-card">Loading student portal...</div>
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
          <h1>Student Portal</h1>
          <p className="portal-subtitle">
            {user?.fullName || user?.name || 'Student'}
            {user?.admissionNo || user?.identifier
              ? ` · Admission No: ${user.admissionNo || user.identifier}`
              : ''}
            {user?.className ? ` · Class: ${user.className}` : ''}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          Sign Out
        </button>
      </header>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="summary-cards">
        <div className="summary-card">
          <span>Average Score</span>
          <strong>{averageScore !== null ? `${averageScore}%` : '—'}</strong>
        </div>
        <div className="summary-card">
          <span>Fee Balance</span>
          <strong>{formatCurrency(fees.balance, fees.currency)}</strong>
        </div>
        <div className="summary-card">
          <span>Attendance Rate</span>
          <strong>
            {attendance.presentRate !== null ? `${attendance.presentRate}%` : '—'}
          </strong>
        </div>
      </div>

      <nav className="portal-tabs" aria-label="Student Portal Sections">
        <button
          type="button"
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          type="button"
          className={activeTab === 'results' ? 'active' : ''}
          onClick={() => setActiveTab('results')}
        >
          Exam Results ({results.length})
        </button>
        <button
          type="button"
          className={activeTab === 'fees' ? 'active' : ''}
          onClick={() => setActiveTab('fees')}
        >
          Fee Statement
        </button>
        <button
          type="button"
          className={activeTab === 'attendance' ? 'active' : ''}
          onClick={() => setActiveTab('attendance')}
        >
          Attendance
        </button>
      </nav>

      {activeTab === 'overview' && (
        <section className="academy-card">
          <h2>Academic &amp; Account Summary</h2>
          <dl className="details-list">
            <div>
              <dt>Student Name</dt>
              <dd>{user?.fullName || user?.name || '—'}</dd>
            </div>
            <div>
              <dt>Admission Number</dt>
              <dd>{user?.admissionNo || user?.identifier || '—'}</dd>
            </div>
            <div>
              <dt>Class / Stream</dt>
              <dd>{user?.className || user?.stream || '—'}</dd>
            </div>
            <div>
              <dt>Total Fees Billed</dt>
              <dd>{formatCurrency(fees.totalBilled, fees.currency)}</dd>
            </div>
            <div>
              <dt>Total Paid</dt>
              <dd>{formatCurrency(fees.totalPaid, fees.currency)}</dd>
            </div>
            <div>
              <dt>Outstanding Balance</dt>
              <dd>{formatCurrency(fees.balance, fees.currency)}</dd>
            </div>
          </dl>
        </section>
      )}

      {activeTab === 'results' && (
        <section className="academy-card">
          <h2>Exam Results</h2>
          {results.length === 0 ? (
            <p className="empty-state">No exam results published yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="portal-table">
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
                      <td>{row.grade || '—'}</td>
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
        <section className="academy-card">
          <h2>Fee Statement</h2>
          <div className="fee-breakdown">
            <div>
              <span>Billed:</span>{' '}
              <strong>{formatCurrency(fees.totalBilled, fees.currency)}</strong>
            </div>
            <div>
              <span>Paid:</span>{' '}
              <strong>{formatCurrency(fees.totalPaid, fees.currency)}</strong>
            </div>
            <div>
              <span>Balance:</span>{' '}
              <strong>{formatCurrency(fees.balance, fees.currency)}</strong>
            </div>
          </div>

          <h3>Payment History</h3>
          {fees.transactions.length === 0 ? (
            <p className="empty-state">No fee transactions recorded yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="portal-table">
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
        <section className="academy-card">
          <h2>Attendance Log</h2>
          {attendance.records.length === 0 ? (
            <p className="empty-state">No attendance records available yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="portal-table">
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
                      <td>{rec.status}</td>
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

export default StudentPortal;