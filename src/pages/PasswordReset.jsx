import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Lock, CheckCircle } from 'lucide-react';
import styles from '../styles/Auth.module.css'; // Reusing the same styles

const PasswordReset = () => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Supabase automatically handles the session from the URL
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
      setTimeout(() => navigate('/'), 3000);
    }
    setLoading(false);
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authWrapper}>
        <div className={styles.header}>
          <div className={styles.logoIcon}><Lock size={32} /></div>
          <h2>Set New Password</h2>
          <p>Enter your new password below</p>
        </div>

        {error && <div className={styles.errorBanner}>{error}</div>}
        {success && (
          <div className={styles.successState}>
            <CheckCircle size={48} className={styles.successIcon} />
            <h3>Password Updated!</h3>
            <p>You can now log in with your new password.</p>
          </div>
        )}

        {!success && (
          <form onSubmit={handlePasswordReset} className={styles.form}>
            <div className={styles.inputGroup}>
              <label htmlFor="password">New Password</label>
              <div className={styles.inputWrapper}>
                <Lock className={styles.inputIcon} size={18} />
                <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? <div className={styles.loader}></div> : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PasswordReset;