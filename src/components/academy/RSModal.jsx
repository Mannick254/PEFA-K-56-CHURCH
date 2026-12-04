import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../supabaseClient';
import styles from '../../styles/academy/RTM.module.css';

const GRADE_LEVELS = [
  'Playgroup',
  'PP1 / PP2 (Preschool)',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
];

const GENDER_OPTIONS = ['Boy', 'Girl'];

const INITIAL_STUDENT_FORM = {
  adminPassId: '',
  fullName: '',
  admissionNo: '',
  gender: '',
  className: '',
  parentContact: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const extractFunctionErrorMessage = async (fnError, data) => {
  if (data?.error) return data.error;
  if (fnError?.context) {
    try {
      const text = await fnError.context.text();
      if (text) {
        try {
          const parsed = JSON.parse(text);
          if (parsed?.error) return parsed.error;
        } catch {
          return text;
        }
      }
    } catch {
      // Ignore unreadable response stream
    }
  }
  return fnError?.message || 'Student registration failed.';
};

const RegisterStudentModal = ({
  isOpen,
  onClose,
  onSessionExpired,
  onSuccess,
}) => {
  const isMountedRef = useRef(true);
  const [form, setForm] = useState(INITIAL_STUDENT_FORM);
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

    const adminPassId = form.adminPassId.trim();
    const fullName = form.fullName.trim();
    const admissionNo = form.admissionNo.trim();
    const gender = form.gender.trim();
    const className = form.className.trim();
    const parentContact = form.parentContact.trim();
    const email = form.email.trim().toLowerCase();
    const effectivePassword = form.password.trim() || admissionNo;

    if (!adminPassId) {
      setError('Admin Pass ID is required to register a student.');
      return;
    }

    if (!fullName || !admissionNo || !gender || !className || !parentContact) {
      setError(
        'Full name, admission number, gender, class/grade, and parent contact are required.'
      );
      return;
    }

    if (effectivePassword.length < 6) {
      setError(
        'Password (defaulting to admission number) must be at least 6 characters long.'
      );
      return;
    }

    if (form.password.trim() && form.password !== form.confirmPassword) {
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
        'register-academy-student',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: {
            adminPassId,
            fullName,
            admissionNo,
            gender,
            className,
            parentContact,
            ...(email ? { email } : {}),
            password: effectivePassword,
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
      const loginInfo = data?.email ? ` (${data.email})` : '';
      setForm(INITIAL_STUDENT_FORM);
      onSuccess?.(
        `Student account created for ${fullName}${loginInfo}. Password: ${effectivePassword}`
      );
      onClose?.();
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message || 'Student registration failed.');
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
      aria-labelledby="register-student-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose?.();
        }
      }}
    >
      <div className={styles.modalCard}>
        <div className={styles.modalHeader}>
          <div>
            <h3 id="register-student-modal-title">Register Student Account</h3>
            <p>Admin session and Admin Pass ID required</p>
          </div>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            disabled={loading}
            aria-label="Close student registration modal"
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
            <label htmlFor="studentModalAdminPassId">
              Admin Pass ID <span className={styles.requiredStar}>*</span>
            </label>
            <input
              id="studentModalAdminPassId"
              name="adminPassId"
              type="password"
              required
              autoComplete="off"
              value={form.adminPassId}
              onChange={handleChange}
              placeholder="Enter special Admin Pass ID"
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="studentModalFullName">
                Student Full Name <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="studentModalFullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                value={form.fullName}
                onChange={handleChange}
                placeholder="e.g. Jane Doe"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="studentModalAdmissionNo">
                Admission Number <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="studentModalAdmissionNo"
                name="admissionNo"
                type="text"
                required
                value={form.admissionNo}
                onChange={handleChange}
                placeholder="e.g. ADM-001"
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="studentModalGender">
                Gender <span className={styles.requiredStar}>*</span>
              </label>
              <select
                id="studentModalGender"
                name="gender"
                required
                value={form.gender}
                onChange={handleChange}
              >
                <option value="">Select Gender</option>
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="studentModalClassName">
                Class / Grade <span className={styles.requiredStar}>*</span>
              </label>
              <select
                id="studentModalClassName"
                name="className"
                required
                value={form.className}
                onChange={handleChange}
              >
                <option value="">Select Grade</option>
                {GRADE_LEVELS.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="studentModalParentContact">
                Parent Contact <span className={styles.requiredStar}>*</span>
              </label>
              <input
                id="studentModalParentContact"
                name="parentContact"
                type="text"
                required
                value={form.parentContact}
                onChange={handleChange}
                placeholder="e.g. 0712345678"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="studentModalEmail">Email Address (Optional)</label>
              <input
                id="studentModalEmail"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Auto-generated from admission no. if blank"
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="studentModalPassword">
                Initial Password (Optional)
              </label>
              <input
                id="studentModalPassword"
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Defaults to Admission No."
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="studentModalConfirmPassword">
                Confirm Password
              </label>
              <input
                id="studentModalConfirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter if custom password"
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
                  Creating Student Account...
                </>
              ) : (
                'Create Student Account'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterStudentModal;