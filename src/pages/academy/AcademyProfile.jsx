import React from 'react';
import AcademyNavbar from '../../components/academy/AcademyNavbar';
import AcademyFooter from '../../components/academy/AcademyFooter';
import styles from '../../styles/academy/SP.module.css';

const AcademyProfile = () => {
  return (
    <div>
      <AcademyNavbar />
      <main className={styles.main}>
        <h1>Student Profile</h1>
        <p>This is the student profile page.</p>
      </main>
      <AcademyFooter />
    </div>
  );
};

export default AcademyProfile;
