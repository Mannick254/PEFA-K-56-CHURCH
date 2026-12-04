import React from 'react';
import styles from '../../../styles/academy/teacher/TPortal.module.css';

const TeacherDashboardHeader = ({ activeTab, setActiveTab }) => {
  const tabs = ['classes', 'lessons', 'attendance', 'grades'];

  return (
    <header className={styles.dashboardHeader}>
      <h1 className={styles.dashboardTitle}>Teacher Dashboard</h1>
      <nav className={styles.dashboardNav}>
        {tabs.map(tab => (
          <button
            key={tab}
            className={`${styles.navButton} ${activeTab === tab ? styles.active : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </nav>
    </header>
  );
};

export default TeacherDashboardHeader;
