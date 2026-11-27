import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import { Mail, Lock, LogIn } from 'lucide-react';
import styles from '../../styles/Auth.module.css';

const LoginForm = ({ setAuthMode }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      window.dispatchEvent(new CustomEvent('login-success'));
      navigate('/');
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <>
      <div className={styles.header}>
        <div className={styles.logoIcon}><LogIn size={32} /></div>
        <h2>Welcome Back</h2>
        <p>Sign in to continue</p>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <form onSubmit={handleLogin} className={styles.form}>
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
          {loading ? <div className={styles.loader}></div> : 'Login'}
        </button>
      </form>

      <div className={styles.separator}>OR</div>

      <button onClick={handleGoogleLogin} className={styles.googleBtn} disabled={loading}>
        Sign In with Google
      </button>

      <div className={styles.footer}>
        <p>Don't have an account? <button onClick={() => setAuthMode('register')}>Sign Up</button></p>
        <p><button onClick={() => setAuthMode('forgotPassword')}>Forgot Password?</button></p>
      </div>
    </>
  );
};

export default LoginForm;