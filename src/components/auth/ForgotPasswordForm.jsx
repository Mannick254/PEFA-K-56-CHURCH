import React, { useState } from 'react';
import { supabase } from '../../supabaseClient';
import { Mail, HelpCircle } from 'lucide-react';
import styles from '../../styles/Auth.module.css';

const ForgotPasswordForm = ({ setAuthMode }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/password-reset`,
    });

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
    setLoading(false);
  };

  return (
    <>
      <div className={styles.header}>
        <div className={styles.logoIcon}><HelpCircle size={32} /></div>
        <h2>Forgot Password</h2>
        <p>Enter your email to reset your password</p>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}
      {success && <div className={styles.infoBanner}>Password reset link sent. Please check your email.</div>}

      <form onSubmit={handlePasswordReset} className={styles.form}>
        <div className={styles.inputGroup}>
          <label htmlFor="email">Email</label>
          <div className={styles.inputWrapper}>
            <Mail className={styles.inputIcon} size={18} />
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>

        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? <div className={styles.loader}></div> : 'Send Reset Link'}
        </button>
      </form>

      <div className={styles.footer}>
        <p>Remembered your password? <button onClick={() => setAuthMode('login')}>Sign In</button></p>
      </div>
    </>
  );
};

export default ForgotPasswordForm;