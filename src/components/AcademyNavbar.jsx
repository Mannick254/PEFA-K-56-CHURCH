import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import styles from '../styles/AcademyNavbar.module.css';
import { supabase } from '../supabaseClient';
import { User, LogIn } from '../icons';

const NAV_LINKS = [
  { name: 'Home', path: '/academy', end: true },
  { name: 'About', path: '/academy/about' },
  { name: 'Admissions', path: '/academy/admissions' },
  { name: 'Academics', path: '/academy/academics' },
  { name: 'Contact', path: '/academy/contact' },
  { name: 'Church', path: '/', end: true },
];

const AcademyNavbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchUser = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (isMounted) {
          setUser(session?.user ?? null);
        }
      } catch (error) {
        console.error('Error fetching user session:', error);
      }
    };

    fetchUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (isMounted) {
          setUser(session?.user ?? null);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const authLink = user ? (
    <Link
      to="/profile"
      className={`${styles.authLink} ${styles.authProfile}`}
    >
      <User size={16} aria-hidden="true" />
      <span>My Profile</span>
    </Link>
  ) : (
    <Link to="/academy/login" className={styles.authLink}>
      <LogIn size={16} aria-hidden="true" />
      <span>Login</span>
    </Link>
  );

  return (
    <div className={`${styles.wrapper} ${scrolled ? styles.scrolled : ''}`}>
      <header className={styles.navbar}>
        <div className={styles.navContainer}>
          <NavLink to="/academy" end className={styles.navbarBrand}>
            <div className={styles.logoWrapper}>
              <img
                src="https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png"
                alt="PEFA FiftySix Academy"
                className={styles.logo}
              />
            </div>
            <div className={styles.brandText}>
              <span className={styles.brandMain}>PEFA FiftySix</span>
              <span className={styles.brandSub}>ACADEMY</span>
            </div>
          </NavLink>

          {/* Desktop Navigation Menu */}
          <nav className={styles.desktopNav} aria-label="Primary navigation">
            <ul className={styles.navList}>
              {NAV_LINKS.map((link) => (
                <li key={link.name}>
                  <NavLink
                    to={link.path}
                    end={link.end}
                    className={({ isActive }) =>
                      `${styles.navLink} ${isActive ? styles.active : ''}`
                    }
                  >
                    {link.name}
                  </NavLink>
                </li>
              ))}
              <li className={styles.authItem}>{authLink}</li>
            </ul>
          </nav>

          {/* Mobile Auth Link */}
          <div className={styles.mobileAuth}>{authLink}</div>
        </div>
      </header>

      {/* Thin Navigation Bar for Mobile */}
      <nav className={styles.thinNav} aria-label="Mobile navigation">
        <ul className={styles.thinNavList}>
          {NAV_LINKS.map((link) => (
            <li key={link.name}>
              <NavLink
                to={link.path}
                end={link.end}
                className={({ isActive }) =>
                  `${styles.thinNavLink} ${isActive ? styles.thinActive : ''}`
                }
              >
                {link.name}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};

export default AcademyNavbar;