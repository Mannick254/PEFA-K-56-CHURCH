import React from 'react';
import { Outlet } from 'react-router-dom';
import AdminNavbar from '../../components/academy/AdminNavbar';
import styles from '../../styles/academy/AcademyAdmin.module.css';

const AcademyAdminLayout = () => {
  return (
    <div className={styles.adminLayout}>
      <AdminNavbar />
      <main className={styles.adminContent}>
        <Outlet />
      </main>
    </div>
  );
};

export default AcademyAdminLayout;
