import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import LoginForm from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';
import ForgotPasswordForm from '../components/auth/ForgotPasswordForm';
import ResetPasswordForm from '../components/auth/ResetPasswordForm';
import styles from '../styles/Auth.module.css';
import Seo from '../components/Seo';

const Auth = ({ initialMode = 'login' }) => {
  const [authMode, setAuthMode] = useState(initialMode);
  const navigate = useNavigate();

  useEffect(() => {
    setAuthMode(initialMode);
  }, [initialMode]);

  const renderForm = () => {
    switch (authMode) {
      case 'register':
        return <RegisterForm setAuthMode={setAuthMode} />;
      case 'forgotPassword':
        return <ForgotPasswordForm setAuthMode={setAuthMode} />;
      case 'resetPassword':
        return <ResetPasswordForm setAuthMode={setAuthMode} />;
      default:
        return <LoginForm setAuthMode={setAuthMode} />;
    }
  };

  return (
    <div className={styles.authContainer}>
      <Seo title="Authentication" />
      <div className={styles.authWrapper}>
        <button onClick={() => navigate('/')} className={styles.closeButton}>
          <X size={24} />
        </button>
        <AnimatePresence mode="wait">
          <motion.div
            key={authMode}
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
            transition={{ duration: 0.3 }}
          >
            {renderForm()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Auth;
