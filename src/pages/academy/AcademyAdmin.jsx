import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  ArrowLeft
} from 'lucide-react';
import styles from '../../styles/academy/AcademyAdmin.module.css';
import AdminAdmissions from './AdminAdmissions';
import AdminFinance from './AdminFinance';
import AdminNavbar from '../../components/academy/AdminNavbar';
import RTModal from '../../components/academy/RTModal';
import RSModal from '../../components/academy/RSModal';
import Dashboard from './admin/Dashboard';

const STATUS_TIMEOUT_MS = 5000;

const SECTION_CONFIG = {
  dashboard: { 
    title: 'Dashboard', 
    description: 'Welcome to the Admin Portal. Select an option to continue.',
    component: Dashboard 
  },
  admissions: {
    title: 'Admissions',
    description: 'Manage student enrollment, including registration and updates.',
    component: AdminAdmissions,
  },
  finance: {
    title: 'Finance',
    description: 'View student financial records, including fees and balances.',
    component: AdminFinance,
  },
  notices: {
    title: 'Notices',
    description: 'Create and manage announcements for the academy portal.',
    component: () => <div className={styles.panel}><h2 className={styles.panelTitle}>Academy Notices</h2><p>Notices management is not yet implemented.</p></div>,
  },
  settings: {
    title: 'Settings',
    description: 'Configure academy settings.',
    component: () => <div className={styles.panel}><h2 className={styles.panelTitle}>Settings</h2><p>Settings management is not yet implemented.</p></div>,
  },
};


const AdminAcademy = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [counts, setCounts] = useState({ admissions: 0, notices: 0 });
  const [fetching, setFetching] = useState(true);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isTeacherModalOpen, setTeacherModalOpen] = useState(false);
  const [isStudentModalOpen, setStudentModalOpen] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [adminName, setAdminName] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  const timeoutRef = useRef(null);
  const mountedRef = useRef(true);

  const isAcademySubdomain = window.location.hostname.includes('academy');

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    navigate('/academy/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && mountedRef.current) {
        setAdminName(user.user_metadata?.full_name || user.email);
      } else if (!user) {
        handleLogout();
      }
    };
    fetchUser();

    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) setGreeting('Good morning');
    else if (hour >= 12 && hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    return () => {
      mountedRef.current = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [handleLogout]);

  useEffect(() => {
    const path = location.pathname;
    const basePath = isAcademySubdomain ? '/' : '/academy/admin/';
    const parts = path.substring(basePath.length).split('/');
    const section = parts[0] || 'dashboard';

    setTeacherModalOpen(path.endsWith('/register-teacher'));
    setStudentModalOpen(path.endsWith('/register-student'));

    setActiveSection(SECTION_CONFIG[section] ? section : 'dashboard');

  }, [location.pathname, isAcademySubdomain]);

  const closeModal = () => {
    const newPath = isAcademySubdomain ? '/' : '/academy/admin';
    navigate(newPath);
  };

  const clearStatus = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (mountedRef.current) setStatus({ type: '', message: '' });
  }, []);

  const showStatus = useCallback((type, message) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (!mountedRef.current) return;

    setStatus({ type, message });
    timeoutRef.current = setTimeout(clearStatus, STATUS_TIMEOUT_MS);
  }, [clearStatus]);

  const loadCounts = useCallback(async () => {
    if (!mountedRef.current) return;
    setFetching(true);
    try {
      const { count, error } = await supabase.from('academy_users').select('id', { count: 'exact', head: true });
      if (error) throw error;
      if (mountedRef.current) setCounts(prev => ({ ...prev, admissions: count || 0 }));
    } catch (err) {
      showStatus('error', err?.message || 'Unable to sync academy counts.');
    } finally {
      if (mountedRef.current) setFetching(false);
    }
  }, [showStatus]);

  useEffect(() => { loadCounts(); }, [loadCounts]);

  const handleNavigation = (section) => {
    const path = isAcademySubdomain ? `/${section}` : `/academy/admin/${section}`;
    navigate(path);
  };
  
  const handleOpenModal = (type) => {
      const path = isAcademySubdomain ? `/register-${type}` : `/academy/admin/register-${type}`;
      navigate(path);
  };

  const currentSectionInfo = SECTION_CONFIG[activeSection];
  const ActiveComponent = currentSectionInfo?.component;
  const isDashboard = activeSection === 'dashboard';

  return (
    <div className={styles.adminLayout}>
      <AdminNavbar onLogout={handleLogout} />
      <main className={styles.adminContent} style={{ paddingTop: 'var(--navbar-height)' }}>
        <div className={styles.sectionHeader}>
          <div>
            {isDashboard ? (
              <h1 className={styles.sectionTitle}>{greeting}, {adminName || 'Admin'}!</h1>
            ) : (
              <button onClick={closeModal} className={styles.backButton}>
                <ArrowLeft size={16} />
                <span>Back to Dashboard</span>
              </button>
            )}
            <p className={styles.sectionSubtitle}>
              {currentSectionInfo?.description}
            </p>
          </div>
          <button
            type="button"
            className={styles.syncButton}
            onClick={loadCounts}
            disabled={fetching}
            aria-label="Refresh counts"
          >
            <RefreshCw size={15} className={fetching ? styles.spinning : ''} />
            <span>{fetching ? 'Syncing...' : 'Sync'}</span>
          </button>
        </div>

        {status.message && (
          <div role="alert" className={`${styles.alert} ${styles[status.type] || ''}`}>
            {status.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span className={styles.alertMessage}>{status.message}</span>
            <button type="button" className={styles.dismissBtn} onClick={clearStatus} aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        )}

        <div className={styles.workspace}>
          {ActiveComponent && (
            <ActiveComponent 
              counts={isDashboard ? counts : undefined} 
              onNavigate={isDashboard ? handleNavigation : undefined} 
              onOpenModal={isDashboard ? handleOpenModal : undefined}
              onNotify={showStatus}
              onRefreshCounts={loadCounts}
              onSessionExpired={handleLogout}
            />
          )}
        </div>
      </main>

      <RTModal isOpen={isTeacherModalOpen} onClose={closeModal} onSuccess={(m) => showStatus('success', m)} onSessionExpired={handleLogout} />
      <RSModal isOpen={isStudentModalOpen} onClose={closeModal} onSuccess={(m) => showStatus('success', m)} onSessionExpired={handleLogout} />
    </div>
  );
};

export default AdminAcademy;
