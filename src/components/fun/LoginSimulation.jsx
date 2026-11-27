import React, { useState, useEffect } from 'react';
import styles from '../../styles/LoginSimulation.module.css';
import { LogIn, CheckCircle } from 'lucide-react';
import { CSSTransition, SwitchTransition } from 'react-transition-group';

const LoginSimulation = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const realEmail = 'member@pefak56.org';
  const realPassword = '************';

  useEffect(() => {
    const cycle = () => {
        setIsLoggedIn(false);
        setEmail('');
        setPassword('');

        const emailTyping = setTimeout(() => {
            realEmail.split('').forEach((char, index) => {
                setTimeout(() => setEmail(prev => prev + char), 100 * index);
            });
        }, 1000);

        const passwordTyping = setTimeout(() => {
            realPassword.split('').forEach((char, index) => {
                setTimeout(() => setPassword(prev => prev + char), 50 * index);
            });
        }, 3000);

        const login = setTimeout(() => {
            setIsLoggedIn(true);
        }, 5000);

        return [emailTyping, passwordTyping, login];
    };

    let timeouts = cycle();

    const interval = setInterval(() => {
        timeouts.forEach(clearTimeout);
        timeouts = cycle();
    }, 8000); // Restart every 8 seconds

    return () => {
        timeouts.forEach(clearTimeout);
        clearInterval(interval);
    };
  }, []);

  return (
    <div className={styles.simulationContainer}>
        <SwitchTransition mode="out-in">
            <CSSTransition
                key={isLoggedIn}
                addEndListener={(node, done) => node.addEventListener("transitionend", done, false)}
                classNames={{
                    enter: styles.fadeEnter,
                    enterActive: styles.fadeEnterActive,
                    exit: styles.fadeExit,
                    exitActive: styles.fadeExitActive
                }}
            >
                {!isLoggedIn ? (
                    <div className={styles.loginModal}>
                        <h2 className={styles.title}>Member Portal</h2>
                        <p className={styles.subtitle}>Secure sign-in for church members</p>
                        <form className={styles.form}>
                        <input
                            type="email"
                            className={styles.input}
                            value={email}
                            readOnly
                        />
                        <input
                            type="password"
                            className={styles.input}
                            value={password}
                            readOnly
                        />
                        <div className={styles.button}>
                            <LogIn size={18} />
                            <span>Signing in...</span>
                        </div>
                        </form>
                    </div>
                ) : (
                    <div className={styles.welcomeScreen}>
                        <CheckCircle size={64} color="#22c55e" style={{ marginBottom: '1rem' }} />
                        <h1 className={styles.welcomeTitle}>Access Granted</h1>
                        <p className={styles.welcomeSubtitle}>Welcome to the member portal.</p>
                    </div>
                )}
            </CSSTransition>
        </SwitchTransition>
    </div>
  );
};

export default LoginSimulation;
