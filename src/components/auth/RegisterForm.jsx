import React, { useState } from 'react';
import { supabase } from '../../supabaseClient';
import { Mail, Lock, User, CheckCircle } from 'lucide-react';
import styles from '../../styles/Auth.module.css';

const RegisterForm = ({ setAuthMode }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className={styles.successState}>
        <CheckCircle className={styles.successIcon} size={48} />
        <h2>Account Created!</h2>
        <p>Please check your email to confirm your account.</p>
        <button
          onClick={() => setAuthMode('login')}
          className={styles.submitBtn}
          style={{ marginTop: '1rem' }}
        >
          Proceed to Login
        </button>
      </div>
    );
  }

  return (
    <>
      <div className={styles.header}>
        <div className={styles.logoIcon}><User size={32} /></div>
        <h2>Create Account</h2>
        <p>Get started with a new account</p>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <form onSubmit={handleRegister} className={styles.form}>
        <div className={styles.inputGroup}>
          <label htmlFor="username">Username</label>
          <div className={styles.inputWrapper}>
            <User className={styles.inputIcon} size={18} />
            <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label htmlFor="email">Email</label>
          <div className={styles.inputWrapper}>
            <Mail className={styles.inputIcon} size={18} />
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label htmlFor="password">Password</label>
          <div className={styles.inputWrapper}>
            <Lock className={styles.inputIcon} size={18} />
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </div>

        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? <div className={styles.loader}></div> : 'Register'}
        </button>
      </form>

      <div className={styles.footer}>
        <p>Already have an account? <button onClick={() => setAuthMode('login')}>Sign In</button></p>
      </div>
    </>
  );
};

export default RegisterForm;
