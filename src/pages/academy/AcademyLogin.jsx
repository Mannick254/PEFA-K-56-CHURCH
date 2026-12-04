import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import RegisterTeacherModal from '../../components/academy/RTModal';
import RegisterStudentModal from '../../components/academy/RSModal';

import styles from '../../styles/academy/Login.module.css';

const ROLE_ORDER = ['student', 'teacher', 'admin'];
const VALID_ROLES = new Set(ROLE_ORDER);

const ROLE_REDIRECTS = {
  admin: '/academy/admin',
  teacher: '/academy/teacher',
  student: '/academy/student',
};

const ROLE_META = {
  student: {
    label: 'Student',
    identifierLabel: 'Admission Number or Email',
    placeholder: 'e.g. ADM-2026-0142 or student@academy.org',
  },
  teacher: {
    label: 'Teacher',
    identifierLabel: 'Staff ID or Email Address',
    placeholder: 'e.g. TCH-019 or staff@academy.org',
  },
  admin: {
    label: 'Admin',
    identifierLabel: 'Admin ID or Email Address',
    placeholder: 'e.g. Excel3 or admin@academy.org',
  },
};

const PROFILE_COLUMNS =
  'id, role, full_name, email, admission_no, staff_id, subject_specialty, class_name, is_active';

const normalizeRole = (candidate, fallback = 'student') => {
  const normalized = typeof candidate === 'string' ? candidate.trim().toLowerCase() : '';
  return VALID_ROLES.has(normalized) ? normalized : fallback;
};

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('academyUser') || 'null');
  } catch {
    return null;
  }
};

const buildNormalizedUser = (authUser, profile, fallbackRole = 'student') => {
  const resolvedRole = normalizeRole(
    profile?.role || authUser.user_metadata?.role,
    fallbackRole
  );

  return {
    id: authUser.id,
    email: profile?.email || authUser.email,
    fullName: profile?.full_name || authUser.user_metadata?.full_name || '',
    role: resolvedRole,
    admissionNo: profile?.admission_no || null,
    staffId: profile?.staff_id || null,
    subjectSpecialty: profile?.subject_specialty || null,
    className: profile?.class_name || null,
  };
};

const AcademyLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const flipTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const [sessionToken, setSessionToken] = useState(() =>
    localStorage.getItem('academyToken')
  );
  const [sessionUser, setSessionUser] = useState(readStoredUser);

  const isAdminLoggedIn = Boolean(sessionToken && sessionUser?.role === 'admin');

  const [roleTab, setRoleTab] = useState('student');
  const roleTabRef = useRef(roleTab);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState('forward');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    roleTabRef.current = roleTab;
  }, [roleTab]);

  const clearSessionState = useCallback(() => {
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    if (!isMountedRef.current) return;
    setSessionToken(null);
    setSessionUser(null);
    setIsTeacherModalOpen(false);
    setIsStudentModalOpen(false);
  }, []);

  const persistSessionState = useCallback((accessToken, normalizedUser) => {
    localStorage.setItem('academyToken', accessToken);
    localStorage.setItem('academyUser', JSON.stringify(normalizedUser));
    if (!isMountedRef.current) return;
    setSessionToken(accessToken);
    setSessionUser(normalizedUser);
  }, []);

  const syncSessionFromSupabase = useCallback(
    async (explicitFallbackRole) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token || !session?.user) {
        clearSessionState();
        return;
      }

      const { data: profile } = await supabase
        .from('academy_users')
        .select(PROFILE_COLUMNS)
        .eq('id', session.user.id)
        .maybeSingle();

      if (profile?.is_active === false) {
        await supabase.auth.signOut().catch(() => {});
        clearSessionState();
        return;
      }

      const existingRole = readStoredUser()?.role;
      const fallbackRole =
        explicitFallbackRole || existingRole || roleTabRef.current || 'student';

      persistSessionState(
        session.access_token,
        buildNormalizedUser(session.user, profile, fallbackRole)
      );
    },
    [clearSessionState, persistSessionState]
  );

  useEffect(() => {
    isMountedRef.current = true;
    syncSessionFromSupabase();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        clearSessionState();
      } else {
        syncSessionFromSupabase();
      }
    });

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [syncSessionFromSupabase, clearSessionState]);

  useEffect(() => {
    if (isAdminLoggedIn) {
      setIsTeacherModalOpen(true);
    }
  }, [isAdminLoggedIn]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) {
        clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    clearSessionState();
    if (!isMountedRef.current) return;
    setError('');
    setSuccess('');
  }, [clearSessionState]);

  const handleRoleSelect = (nextRole) => {
    if (nextRole === roleTab) return;

    const prevIdx = ROLE_ORDER.indexOf(roleTab);
    const nextIdx = ROLE_ORDER.indexOf(nextRole);
    setFlipDirection(nextIdx >= prevIdx ? 'forward' : 'reverse');
    setRoleTab(nextRole);
    setError('');
    setShowPassword(false);

    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
    }

    setIsFlipping(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!isMountedRef.current) return;
        setIsFlipping(true);
        flipTimerRef.current = setTimeout(() => {
          if (isMountedRef.current) {
            setIsFlipping(false);
          }
        }, 620);
      });
    });
  };

  const resolveLoginEmail = async (rawIdentifier, selectedRole) => {
    const trimmed = rawIdentifier.trim();
    if (!trimmed) {
      throw new Error('Please enter your ID or email address.');
    }

    if (trimmed.includes('@')) {
      return trimmed.toLowerCase();
    }

    const { data, error: rpcError } = await supabase.rpc(
      'resolve_academy_login_email',
      {
        p_identifier: trimmed,
        p_role: selectedRole,
      }
    );

    if (rpcError) {
      throw new Error(
        'ID lookup is currently unavailable. Please sign in with your email address.'
      );
    }

    const record = Array.isArray(data) ? data[0] : data;

    if (!record?.email) {
      throw new Error(
        `No active ${
          ROLE_META[selectedRole]?.label.toLowerCase() || ''
        } account found for that ID. Try signing in with your email address.`
      );
    }

    if (record.is_active === false) {
      throw new Error(
        'This account is inactive. Contact the academy administrator.'
      );
    }

    return record.email.trim().toLowerCase();
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const loginEmail = await resolveLoginEmail(identifier, roleTab);

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (signInError || !data?.session?.access_token || !data?.user) {
        throw new Error(signInError?.message || 'Invalid login credentials.');
      }

      const { data: profile, error: profileError } = await supabase
        .from('academy_users')
        .select(PROFILE_COLUMNS)
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut().catch(() => {});
        clearSessionState();
        throw new Error(profileError.message || 'Unable to load user profile.');
      }

      if (!profile) {
        await supabase.auth.signOut().catch(() => {});
        clearSessionState();
        throw new Error('Academy profile not found. Contact the administrator.');
      }

      if (profile.is_active === false) {
        await supabase.auth.signOut().catch(() => {});
        clearSessionState();
        throw new Error('This account is inactive. Contact the administrator.');
      }

      const actualRole = normalizeRole(profile.role, '');
      if (actualRole !== roleTab) {
        await supabase.auth.signOut().catch(() => {});
        clearSessionState();
        const actualRoleLabel = ROLE_META[actualRole]?.label || profile.role;
        throw new Error(
          `This account is registered as a ${actualRoleLabel}. Please switch to the ${actualRoleLabel} tab to sign in.`
        );
      }

      const normalizedUser = buildNormalizedUser(data.user, profile, roleTab);
      persistSessionState(data.session.access_token, normalizedUser);

      const targetRoute =
        location.state?.from?.pathname ||
        ROLE_REDIRECTS[normalizedUser.role] ||
        '/academy';

      navigate(targetRoute, { replace: true });
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message || 'Unable to sign in right now.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const activeRole = ROLE_META[roleTab] || ROLE_META.student;
  const backPath = isAdminLoggedIn ? '/academy/admin' : '/academy';
  const backLabel = isAdminLoggedIn
    ? 'Back to Academy Admin'
    : 'Back to Academy';

  const flipClass = isFlipping
    ? flipDirection === 'reverse'
      ? styles.coinFlipReverse
      : styles.coinFlipForward
    : '';

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Link to={backPath} className={styles.backLink}>
            &larr; {backLabel}
          </Link>
          <h2>Academy Portal</h2>
          <p>
            {isAdminLoggedIn
              ? 'Admin authenticated. Register a teacher or student account via the modals.'
              : 'Sign in to access results, fees, classes, or administration.'}
          </p>
        </div>

        {isAdminLoggedIn && (
          <div className={styles.adminBanner}>
            <div>
              <span className={styles.adminBadge}>Admin Session</span>
              <span className={styles.adminMeta}>
                Signed in as{' '}
                {sessionUser?.fullName || sessionUser?.email || 'Administrator'}
              </span>
            </div>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={handleLogout}
            >
              Sign out
            </button>
          </div>
        )}

        {error && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className={`${styles.alert} ${styles.alertSuccess}`} role="status">
            {success}
          </div>
        )}

        {isAdminLoggedIn ? (
          <div className={styles.form}>
            <button
              type="button"
              className={styles.submitBtn}
              onClick={() => {
                setError('');
                setIsStudentModalOpen(false);
                setIsTeacherModalOpen(true);
              }}
            >
              Open Teacher Registration Modal
            </button>
            <button
              type="button"
              className={styles.submitBtn}
              onClick={() => {
                setError('');
                setIsTeacherModalOpen(false);
                setIsStudentModalOpen(true);
              }}
            >
              Open Student Registration Modal
            </button>
            <Link to="/academy/admin" className={styles.secondaryBtn}>
              Go to Academy Admin
            </Link>
          </div>
        ) : (
          <div className={styles.coinStage}>
            <div className={`${styles.coinBody} ${flipClass}`}>
              <form onSubmit={handleLoginSubmit} className={styles.form}>
                <div
                  className={styles.roleSelector}
                  role="group"
                  aria-label="Select portal role"
                >
                  {Object.entries(ROLE_META).map(([id, meta]) => (
                    <button
                      key={id}
                      type="button"
                      className={`${styles.roleChip} ${
                        roleTab === id ? styles.roleChipSelected : ''
                      }`}
                      aria-pressed={roleTab === id}
                      onClick={() => handleRoleSelect(id)}
                    >
                      {meta.label}
                    </button>
                  ))}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="identifier">{activeRole.identifierLabel}</label>
                  <input
                    id="identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={activeRole.placeholder}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="password">Password / PIN</label>
                  <div className={styles.inputWithAction}>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      className={styles.inputActionBtn}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className={styles.submitBtn}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className={styles.spinner} aria-hidden="true" />
                      Signing in...
                    </>
                  ) : (
                    `Sign In as ${activeRole.label}`
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <RegisterTeacherModal
        isOpen={isAdminLoggedIn && isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        onSessionExpired={handleLogout}
        onSuccess={(msg) => {
          setError('');
          setSuccess(msg);
        }}
      />

      <RegisterStudentModal
        isOpen={isAdminLoggedIn && isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSessionExpired={handleLogout}
        onSuccess={(msg) => {
          setError('');
          setSuccess(msg);
        }}
      />
    </div>
  );
};

export default AcademyLogin;