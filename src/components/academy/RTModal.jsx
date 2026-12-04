import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../supabaseClient';
import styles from '../../styles/academy/RTM.module.css';

const INITIAL_TEACHER_FORM = {
  adminPassId: '',
  fullName: '',
  email: '',
  staffId: '',
  subjectSpecialty: '',
  password: '',
  confirmPassword: '',
};

const extractFunctionErrorMessage = async (fnError, data) => {
  if (data?.error) return data.error;
  if (fnError?.context && typeof fnError.context.json === 'function') {
    try {
      const payload = await fnError.context.json();
      if (payload?.error) return payload.error;
    } catch {
      // Ignore non-JSON error responses
    }
  }
  return fnError?.message || 'Teacher registration failed.';
};

const RegisterTeacherModal = ({
  isOpen,
  onClose,
  onSessionExpired,
  onSuccess,
}) => {
  const isMountedRef = useRef(true);
  const [form, setForm] = useState(INITIAL_TEACHER_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setError('');
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.adminPassId.trim()) {
      setError('Admin Pass ID is required to register a teacher.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const {
        data: { session: freshSession },
      } = await supabase.auth.refreshSession();

      const accessToken =
        freshSession?.access_token ||
        (await supabase.auth.getSession()).data?.session?.access_token;

      if (!accessToken) {
        await onSessionExpired?.();
        throw new Error('Your admin session has expired. Please sign in again.');
      }

      const { data, error: fnError } = await supabase.functions.invoke(
        'register-academy-teacher',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: {
            adminPassId: form.adminPassId.trim(),
            fullName: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            staffId: form.staffId.trim() || null,
            subjectSpecialty: form.subjectSpecialty.trim() || null,
            password: form.password,
          },
        }
      );

      if (fnError) {
        if (fnError.context?.status === 401) {
          await onSessionExpired?.();
        }
        const detail = await extractFunctionErrorMessage(fnError, data);
        throw new Error(detail);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!isMountedRef.current) return;
      const createdName = form.fullName.trim() || form.email.trim();
      setForm(INITIAL_TEACHER_FORM);
      onSuccess?.(`Teacher account created for ${createdName}.`);
      onClose?.();
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message || 'Teacher registration failed.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-teacher-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose?.();
        }
      }}
    >
      <div className={styles.modalCard}>
        <div className={styles.modalHeader}>
          <div>
            <h3 id="register-teacher-modal-title">Register Teacher Account</h3>
            <p>Admin session and Admin Pass ID required</p>
          </div>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            disabled={loading}
            aria-label="Close teacher registration modal"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label htmlFor="modalAdminPassId">
              Admin Pass ID <span className={styles.requiredStar}>*</span>
            </label>
            <input
              id="modalAdminPassId"
              name="adminPassId"
              type="password"
              required
              autoComplete="off"
              value={form.adminPassId}
              onChange={handleChange}
              placeholder="Enter special Admin Pass ID"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="modalFullName">
              Full Name <span className={styles.requiredStar}>*</span>
            </label>
            <input
              id="modalFullName"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              value={form.fullName}
              onChange={handleChange}
              placeholder="e.g. Grace Mwangi"
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="modalEmail">
                Email Address <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="modalEmail"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="grace@academy.org"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="modalStaffId">Staff / TSC Number</label>
              <input
                id="modalStaffId"
                name="staffId"
                type="text"
                value={form.staffId}
                onChange={handleChange}
                placeholder="Optional staff code"
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="modalSubjectSpecialty">
              Subject / Class Assigned
            </label>
            <input
              id="modalSubjectSpecialty"
              name="subjectSpecialty"
              type="text"
              value={form.subjectSpecialty}
              onChange={handleChange}
              placeholder="e.g. Mathematics & Science"
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="modalRegPassword">
                Initial Password <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="modalRegPassword"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min. 6 characters"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="modalConfirmPassword">
                Confirm Password <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="modalConfirmPassword"
                name="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
              />
            </div>
          </div>

          <div className={styles.modalActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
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
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterTeacherModal;