import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AcademyNavbar from '../../components/AcademyNavbar';
import AcademyFooter from '../../components/AcademyFooter';
import Breadcrumb from '../../components/Breadcrumb';
import styles from '../../styles/academy/AcademyLayout.module.css';

const AcademyLayout = () => {
  const location = useLocation();
  const isAcademySubdomain = window.location.hostname.includes('academy');
  
  // Determine if the current page is the academy's homepage
  const isHomePage = isAcademySubdomain 
    ? location.pathname === '/' 
    : location.pathname === '/academy' || location.pathname === '/academy/';

  return (
    <div className={styles.layout}>
      <AcademyNavbar />
      <main className={styles.content}>
        {!isHomePage && (
          <div className="breadcrumb-container">
            <Breadcrumb />
          </div>
        )}
        <Outlet />
      </main>
      <AcademyFooter />
    </div>
  );
};

export default AcademyLayout;
