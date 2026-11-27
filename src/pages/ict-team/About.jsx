import React from 'react';
import IctNavbar from '../../components/IctNavbar';
import IctFooter from '../../components/IctFooter';
import Seo from '../../components/Seo';
import styles from '../../styles/IctAbout.module.css';
import { Target, Eye } from 'lucide-react';

const IctAbout = () => {
  return (
    <div className={styles.pageContainer}>
      <Seo
        title="About the ICT Team | PEFAK56"
        description="Learn about the mission, vision, and members of the PEFA Kawangware 56 ICT Team."
        keywords="church ICT team, technology in ministry, digital evangelism, PEFAK56 tech team"
      />
      <IctNavbar />
      <main className={styles.mainContent}>
        <header className={styles.aboutHeader}>
          <h1>About the ICT Team</h1>
          <p>We are a dedicated team of professionals passionate about using technology to spread the gospel and enhance the ministry of PEFA Kawangware 56.</p>
        </header>

        <section className={styles.missionVisionSection}>
          <div className={styles.missionVisionCard}>
            <Eye size={48} className={styles.icon} />
            <h2>Our Vision</h2>
            <p>To be a center of excellence in church media and technology, pioneering digital solutions that advance the kingdom of God.</p>
          </div>
          <div className={styles.missionVisionCard}>
            <Target size={48} className={styles.icon} />
            <h2>Our Mission</h2>
            <p>To develop and manage the digital infrastructure of PEFA Kawangware 56, including live streaming, website, and other digital platforms, to effectively communicate the message of Christ.</p>
          </div>
        </section>
      </main>
      <IctFooter />
    </div>
  );
};

export default IctAbout;
