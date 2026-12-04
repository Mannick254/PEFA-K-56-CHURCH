import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { Search } from 'lucide-react';
import styles from '../../styles/academy/AA.module.css'; // Reusing styles

const formatKes = (amount) =>
  `KES ${Number(amount || 0).toLocaleString('en-KE', {
    maximumFractionDigits: 0,
  })}`;

const FinanceSummary = ({ summary }) => {
    const { totalBilled, totalPaid, totalBalance } = summary;

    if (totalBilled === 0 && totalPaid === 0) {
        return (
            <div style={{ padding: '1.5rem', backgroundColor: '#f9fafb', borderRadius: '8px', marginBottom: '2rem' }}>
                <h4 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>Overall Financial Summary</h4>
                <p>No financial data to display yet.</p>
            </div>
        );
    }
    
    const paidPercentage = totalBilled > 0 ? (totalPaid / totalBilled) * 100 : 0;

    let statusText = 'Needs Attention';
    let statusColor = '#ef4444'; // red-500

    if (paidPercentage >= 80) {
        statusText = 'Excellent';
        statusColor = '#22c55e'; // green-500
    } else if (paidPercentage >= 50) {
        statusText = 'Good';
        statusColor = '#f97316'; // orange-500
    }

    return (
        <div style={{ padding: '1.5rem', backgroundColor: '#f9fafb', borderRadius: '8px', marginBottom: '2rem' }}>
            <h4 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>Overall Financial Summary</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                <div>
                    <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Billed</span>
                    <strong style={{ display: 'block', fontSize: '1.25rem' }}>{formatKes(totalBilled)}</strong>
                </div>
                <div>
                    <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Paid</span>
                    <strong style={{ display: 'block', fontSize: '1.25rem', color: '#10b981' }}>{formatKes(totalPaid)}</strong>
                </div>
                <div>
                    <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Balance</span>
                    <strong style={{ display: 'block', fontSize: '1.25rem', color: totalBalance > 0 ? '#ef4444' : '#22c55e' }}>
                        {formatKes(totalBalance)}
                    </strong>
                </div>
            </div>
            
            <div style={{ marginTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                    <span>Collection Progress</span>
                    <span>{paidPercentage.toFixed(1)}%</span>
                </div>
                <div style={{ width: '100%', backgroundColor: '#e5e7eb', borderRadius: '9999px', height: '12px', overflow: 'hidden' }}>
                    <div 
                        style={{ width: `${paidPercentage}%`, backgroundColor: '#34d399', height: '100%' }}
                    ></div>
                </div>
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}>
                <span style={{ fontWeight: '600' }}>Collection Status:</span>
                <span style={{ color: statusColor, fontWeight: '700' }}>
                    <span style={{display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor, marginRight: '4px'}}></span>
                    {statusText}
                </span>
            </div>
        </div>
    );
};

const SortIndicator = ({ active, direction }) => (
    <span className={styles.sortIcons} aria-hidden="true">
        <svg width="10" height="14" viewBox="0 0 10 14" fill="none">
            <path d="M5 1L9 5H1L5 1Z" fill={active && direction === 'asc' ? '#111827' : '#cbd5e1'} />
            <path d="M5 13L1 9H9L5 13Z" fill={active && direction === 'desc' ? '#111827' : '#cbd5e1'} />
        </svg>
    </span>
);

const ROWS_PER_PAGE = 15;

const AdminFinance = ({ onNotify }) => {
    const [students, setStudents] = useState([]);
    const [fetching, setFetching] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'full_name', direction: 'asc' });
    const [currentPage, setCurrentPage] = useState(1);

    const showStatus = useCallback((type, message) => {
        if (typeof onNotify === 'function') {
            onNotify(type, message);
        }
    }, [onNotify]);

    const loadFinanceData = useCallback(async () => {
        setFetching(true);
        const { data, error } = await supabase
            .from('academy_users')
            .select('id, full_name, admission_no, academy_fee_accounts(total_billed, total_paid, balance)')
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
        loadFinanceData();
    }, [loadFinanceData]);

    const financeSummary = useMemo(() => {
        return students.reduce(
            (acc, student) => {
                const feeAccount = Array.isArray(student.academy_fee_accounts)
                    ? student.academy_fee_accounts[0]
                    : student.academy_fee_accounts;
    
                if (feeAccount) {
                    const billed = Number(feeAccount.total_billed || 0);
                    const paid = Number(feeAccount.total_paid || 0);
                    const balance = feeAccount.balance != null ? Number(feeAccount.balance) : billed - paid;
    
                    acc.totalBilled += billed;
                    acc.totalPaid += paid;
                    acc.totalBalance += balance;
                }
    
                return acc;
            },
            { totalBilled: 0, totalPaid: 0, totalBalance: 0 }
        );
    }, [students]);

    const handleSort = (key) => {
        setSortConfig((prev) => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
        }));
        setCurrentPage(1);
    };

    const filteredAndSortedStudents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        const filtered = q
            ? students.filter((item) => (
                (item.full_name || '').toLowerCase().includes(q) ||
                (item.admission_no || '').toLowerCase().includes(q)
            ))
            : students;

        const getFeeValues = (row) => {
            const account = Array.isArray(row.academy_fee_accounts)
                ? row.academy_fee_accounts[0]
                : row.academy_fee_accounts;
            
            const billed = Number(account?.total_billed || 0);
            const paid = Number(account?.total_paid || 0);
            const balance = account?.balance != null ? Number(account.balance) : billed - paid;

            return { total_billed: billed, total_paid: paid, balance };
        };

        return [...filtered].sort((a, b) => {
            const { key, direction } = sortConfig;
            const multiplier = direction === 'asc' ? 1 : -1;

            if (['total_billed', 'total_paid', 'balance'].includes(key)) {
                const feesA = getFeeValues(a);
                const feesB = getFeeValues(b);
                return (feesA[key] - feesB[key]) * multiplier;
            }

            const valA = String(a[key] || '').toLowerCase();
            const valB = String(b[key] || '').toLowerCase();
            return valA.localeCompare(valB, undefined, { numeric: true }) * multiplier;
        });
    }, [students, searchQuery, sortConfig]);

    const totalPages = Math.max(1, Math.ceil(filteredAndSortedStudents.length / ROWS_PER_PAGE));

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const paginatedStudents = useMemo(() => {
        const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
        return filteredAndSortedStudents.slice(startIndex, startIndex + ROWS_PER_PAGE);
    }, [filteredAndSortedStudents, currentPage]);

    return (
        <section className={styles.panel}>
            <div className={styles.toolbar}>
                <div className={styles.toolbarLeft}>
                    <h2>Finance Overview</h2>
                    <span className={styles.countPill}>{students.length} Students</span>
                </div>
            </div>

            <FinanceSummary summary={financeSummary} />

            <div className={styles.tableControls}>
                <div /> 
                <div className={styles.tableSearchWrap}>
                    <Search size={14} className={styles.tableSearchIcon} aria-hidden="true" />
                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                        }}
                        placeholder="Search by name or admission no..."
                        aria-label="Search students"
                    />
                </div>
            </div>

            {fetching ? (
                <div className={styles.emptyBox}>Loading financial data...</div>
            ) : students.length === 0 ? (
                <div className={styles.emptyBox}>No student financial data found.</div>
            ) : filteredAndSortedStudents.length === 0 ? (
                <div className={styles.emptyBox}>No students found matching &quot;{searchQuery}&quot;.</div>
            ) : (
                <>
                    <div className={styles.tableWrapper}>
                        <table className={styles.dataTable}>
                            <thead>
                                <tr>
                                    <th onClick={() => handleSort('admission_no')}>
                                        <div className={styles.thContent}>
                                            <span>Admission No</span>
                                            <SortIndicator active={sortConfig.key === 'admission_no'} direction={sortConfig.direction} />
                                        </div>
                                    </th>
                                    <th onClick={() => handleSort('full_name')}>
                                        <div className={styles.thContent}>
                                            <span>Name</span>
                                            <SortIndicator active={sortConfig.key === 'full_name'} direction={sortConfig.direction} />
                                        </div>
                                    </th>
                                    <th onClick={() => handleSort('total_billed')}>
                                        <div className={styles.thContent}>
                                            <span>Billed</span>
                                            <SortIndicator active={sortConfig.key === 'total_billed'} direction={sortConfig.direction} />
                                        </div>
                                    </th>
                                    <th onClick={() => handleSort('total_paid')}>
                                        <div className={styles.thContent}>
                                            <span>Paid</span>
                                            <SortIndicator active={sortConfig.key === 'total_paid'} direction={sortConfig.direction} />
                                        </div>
                                    </th>
                                    <th onClick={() => handleSort('balance')}>
                                        <div className={styles.thContent}>
                                            <span>Balance</span>
                                            <SortIndicator active={sortConfig.key === 'balance'} direction={sortConfig.direction} />
                                        </div>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedStudents.map((student) => {
                                    const feeAccount = Array.isArray(student.academy_fee_accounts)
                                      ? student.academy_fee_accounts[0]
                                      : student.academy_fee_accounts;

                                    const billed = Number(feeAccount?.total_billed || 0);
                                    const paid = Number(feeAccount?.total_paid || 0);
                                    const balance = feeAccount?.balance != null ? Number(feeAccount.balance) : billed - paid;

                                    return (
                                        <tr key={student.id}>
                                            <td>{student.admission_no || 'N/A'}</td>
                                            <td>{student.full_name}</td>
                                            <td>{formatKes(billed)}</td>
                                            <td>{formatKes(paid)}</td>
                                            <td className={balance > 0 ? styles.balancePending : styles.balanceCleared}>
                                                {formatKes(balance)}
                                            </td>
                                        </tr>
                                    );
                                })}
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
                                        className={`${styles.pageBtn} ${currentPage === page ? styles.pageBtnActive : ''}`}>
                                        {page}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
};

export default AdminFinance;
