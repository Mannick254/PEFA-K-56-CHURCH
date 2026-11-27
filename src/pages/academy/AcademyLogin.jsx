import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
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
    placeholder: 'e.g. staff@academy.org or TCH-019',
  },
  admin: {
    label: 'Admin',
    identifierLabel: 'Admin ID or Email Address',
    placeholder: 'e.g. 4020 or example.com',
  },
};

const INITIAL_TEACHER_FORM = {
  adminPassId: '',
  fullName: '',
  email: '',
  staffId: '',
  subjectSpecialty: '',
  password: '',
  confirmPassword: '',
};

const PROFILE_COLUMNS =
  'id, role, full_name, email, admission_no, staff_id, subject_specialty, class_name, is_active';

const normalizeRole = (candidate, fallback = 'student') => {
  if (candidate && VALID_ROLES.has(candidate)) return candidate;
  return fallback;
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

const sanitizeIlikePattern = (value) =>
  value.replace(/[,()*\\]/g, '').replace(/[%_]/g, '\\$&').trim();

const AcademyLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const flipTimerRef = useRef(null);

  const [sessionToken, setSessionToken] = useState(() =>
    localStorage.getItem('academyToken')
  );
  const [sessionUser, setSessionUser] = useState(readStoredUser);

  const isAdminLoggedIn = Boolean(sessionToken && sessionUser?.role === 'admin');

  // 'login' | 'register-teacher' (only allowed when isAdminLoggedIn is true)
  const [mode, setMode] = useState('login');
  const [roleTab, setRoleTab] = useState('student');
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState('forward');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Teacher registration state
  const [teacherForm, setTeacherForm] = useState(INITIAL_TEACHER_FORM);

  const clearSessionState = useCallback(() => {
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    setSessionToken(null);
    setSessionUser(null);
  }, []);

  const persistSessionState = useCallback((accessToken, normalizedUser) => {
    localStorage.setItem('academyToken', accessToken);
    localStorage.setItem('academyUser', JSON.stringify(normalizedUser));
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
        explicitFallbackRole || existingRole || roleTab || 'student';

      persistSessionState(
        session.access_token,
        buildNormalizedUser(session.user, profile, fallbackRole)
      );
    },
    [clearSessionState, persistSessionState, roleTab]
  );

  useEffect(() => {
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

    return () => subscription.unsubscribe();
  }, [syncSessionFromSupabase, clearSessionState]);

  useEffect(() => {
    if (!isAdminLoggedIn && mode === 'register-teacher') {
      setMode('login');
    }
  }, [isAdminLoggedIn, mode]);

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
    setMode('login');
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
        setIsFlipping(true);
        flipTimerRef.current = setTimeout(() => {
          setIsFlipping(false);
        }, 620);
      });
    });
  };

  const handleTeacherChange = (e) => {
    const { name, value } = e.target;
    setTeacherForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleModeSwitch = (nextMode) => {
    if (nextMode === 'register-teacher' && !isAdminLoggedIn) {
      setError('Sign in as an administrator first to register a teacher.');
      return;
    }
    setMode(nextMode);
    setError('');
    setSuccess('');
    setShowPassword(false);
  };

  const resolveLoginEmail = async (rawIdentifier, selectedRole) => {
    const trimmed = rawIdentifier.trim();
    if (trimmed.includes('@')) {
      return trimmed.toLowerCase();
    }

    // 1. Primary lookup via SECURITY DEFINER RPC (safe under strict RLS)
    const { data: rpcEmail, error: rpcError } = await supabase.rpc(
      'resolve_academy_login_email',
      {
        p_identifier: trimmed,
        p_role: selectedRole,
      }
    );

    if (!rpcError && rpcEmail) {
      return String(rpcEmail).toLowerCase();
    }

    // 2. Fallback direct lookup if RPC is unavailable
    const safeId = sanitizeIlikePattern(trimmed);
    const { data, error: lookupError } = await supabase
      .from('academy_users')
      .select('email, role, is_active')
      .eq('role', selectedRole)
      .or(`staff_id.ilike.${safeId},admission_no.ilike.${safeId}`)
      .maybeSingle();

    if (lookupError && rpcError) {
      throw new Error(
        'ID lookup is currently unavailable. Please sign in with your email address.'
      );
    }

    if (!data?.email) {
      throw new Error(
        `No active ${
          ROLE_META[selectedRole]?.label.toLowerCase() || ''
        } account found for that ID. Try signing in with your email address.`
      );
    }

    if (data.is_active === false) {
      throw new Error(
        'This account is inactive. Contact the academy administrator.'
      );
    }

    return data.email.toLowerCase();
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

      if (profile.role !== roleTab) {
        await supabase.auth.signOut().catch(() => {});
        clearSessionState();
        const actualRoleLabel = ROLE_META[profile.role]?.label || profile.role;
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
      setError(err.message || 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isAdminLoggedIn || !sessionToken) {
      setError('Only a logged-in administrator can register a teacher.');
      setMode('login');
      return;
    }

    if (!teacherForm.adminPassId.trim()) {
      setError('Admin Pass ID is required to register a teacher.');
      return;
    }

    if (teacherForm.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (teacherForm.password !== teacherForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const {
        data: { session: freshSession },
      } = await supabase.auth.refreshSession();

      const accessToken = freshSession?.access_token || sessionToken;

      const { data, error: fnError } = await supabase.functions.invoke(
        'register-academy-teacher',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: {
            adminPassId: teacherForm.adminPassId.trim(),
            fullName: teacherForm.fullName.trim(),
            email: teacherForm.email.trim().toLowerCase(),
            staffId: teacherForm.staffId.trim() || null,
            subjectSpecialty: teacherForm.subjectSpecialty.trim() || null,
            password: teacherForm.password,
          },
        }
      );

      if (fnError) {
        if (fnError.context?.status === 401) {
          await handleLogout();
        }
        throw new Error(fnError.message || 'Teacher registration failed.');
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      const createdName =
        teacherForm.fullName.trim() || teacherForm.email.trim();
      setSuccess(`Teacher account created for ${createdName}.`);
      setTeacherForm(INITIAL_TEACHER_FORM);
    } catch (err) {
      setError(err.message || 'Teacher registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const activeRole = ROLE_META[roleTab] || ROLE_META.student;

  const flipClass = isFlipping
    ? flipDirection === 'reverse'
      ? styles.coinFlipReverse
      : styles.coinFlipForward
    : '';

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Link to="/academy" className={styles.backLink}>
            &larr; Back to Academy
          </Link>
          <h2>Academy Portal</h2>
          <p>
            {mode === 'login'
              ? 'Sign in to access results, fees, classes, or administration.'
              : 'Register a New Teacher Account (Admin Session & Pass ID Required)'}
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

        {isAdminLoggedIn && (
          <div
            className={styles.modeTabs}
            role="tablist"
            aria-label="Admin Portal Mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`${styles.modeTab} ${
                mode === 'login' ? styles.modeTabActive : ''
              }`}
              onClick={() => handleModeSwitch('login')}
            >
              Portal Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register-teacher'}
              className={`${styles.modeTab} ${
                mode === 'register-teacher' ? styles.modeTabActive : ''
              }`}
              onClick={() => handleModeSwitch('register-teacher')}
            >
              Register Teacher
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

        {mode === 'login' || !isAdminLoggedIn ? (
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
        ) : (
          <form onSubmit={handleTeacherRegisterSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="adminPassId">
                Admin Pass ID <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="adminPassId"
                name="adminPassId"
                type="password"
                required
                autoComplete="off"
                value={teacherForm.adminPassId}
                onChange={handleTeacherChange}
                placeholder="Enter special Admin Pass ID"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="fullName">
                Full Name <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                value={teacherForm.fullName}
                onChange={handleTeacherChange}
                placeholder="e.g. Grace Mwangi"
              />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="email">
                  Email Address <span className={styles.requiredStar}>*</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={teacherForm.email}
                  onChange={handleTeacherChange}
                  placeholder="grace@academy.org"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="staffId">Staff / TSC Number</label>
                <input
                  id="staffId"
                  name="staffId"
                  type="text"
                  value={teacherForm.staffId}
                  onChange={handleTeacherChange}
                  placeholder="Optional staff code"
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="subjectSpecialty">Subject / Class Assigned</label>
              <input
                id="subjectSpecialty"
                name="subjectSpecialty"
                type="text"
                value={teacherForm.subjectSpecialty}
                onChange={handleTeacherChange}
                placeholder="e.g. Mathematics & Science"
              />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label htmlFor="regPassword">
                  Initial Password <span className={styles.requiredStar}>*</span>
                </label>
                <input
                  id="regPassword"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={teacherForm.password}
                  onChange={handleTeacherChange}
                  placeholder="Min. 6 characters"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="confirmPassword">
                  Confirm Password <span className={styles.requiredStar}>*</span>
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={teacherForm.confirmPassword}
                  onChange={handleTeacherChange}
                  placeholder="Re-enter password"
                />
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
                  Creating Teacher Account...
                </>
              ) : (
                'Create Teacher Account'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AcademyLogin;