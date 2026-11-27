import IctNavbar from '../../components/IctNavbar';
import IctFooter from '../../components/IctFooter';
import Seo from '../../components/Seo';
import styles from '../../styles/IctHome.aljazeera.module.css';
import { Server, Radio, Code, Cloud } from 'lucide-react';
import ServiceAdvert from '../../components/ServiceAdvert';

const IctHome = () => {
  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="PEFAK56 ICT Team | Digital Ministry Architects"
        description="The official landing page for the PEFA Kawangware 56 ICT Team. Discover our vision and work in pioneering digital solutions for ministry."
        keywords="PEFAK56 ICT, church technology, digital ministry, software engineering, live streaming"
      />
      
      <IctNavbar />

      <header className={styles.heroSection}>
        <div className={styles.heroBackground}></div>
        <div className={styles.heroOverlay}></div>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            Architects of <span className={styles.highlightText}>Digital Ministry</span>
          </h1>
          <p className={styles.heroSubtitle}>
            A multidisciplinary team of software engineers, media producers, and cloud strategists pioneering broadcast-grade and enterprise solutions.
          </p>
        </div>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.container}>
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <span className={styles.kicker}>WHAT WE DO</span>
              <h2>Our Core Services</h2>
              <p>We build and manage the digital infrastructure that powers PEFA Kawangware 56.</p>
            </div>
            <div className={styles.servicesGrid}>
              <div className={styles.serviceCard}>
                <Server size={48} className={styles.serviceIcon} />
                <h3>Enterprise Systems</h3>
                <p>Developing and managing internal software for church administration, member management, and financial tracking.</p>
              </div>
              <div className={styles.serviceCard}>
                <Radio size={48} className={styles.serviceIcon} />
                <h3>Live Production</h3>
                <p>Broadcasting high-quality, multi-platform live streams of our services and events to a global audience.</p>
              </div>
              <div className={styles.serviceCard}>
                <Cloud size={48} className={styles.serviceIcon} />
                <h3>Cloud & Infrastructure</h3>
                <p>Architecting and maintaining a scalable, secure, and resilient cloud infrastructure for all our digital assets.</p>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <ServiceAdvert />
          </section>

          <section className={`${styles.section} ${styles.stackSection}`}>
            <div className={styles.sectionHeader}>
              <span className={styles.kicker}>TECHNOLOGY STACK</span>
              <h2>Our Core Technologies</h2>
              <p>We leverage a modern, robust stack to build and deliver our services.</p>
            </div>
            <div className={styles.stackGrid}>
                <div className={styles.stackItem}><Code size={48} className={styles.stackIcon} /><span>React</span></div>
                <div className={styles.stackItem}><Code size={48} className={styles.stackIcon} /><span>Node.js</span></div>
                <div className={styles.stackItem}><Code size={48} className={styles.stackIcon} /><span>Vite</span></div>
                <div className={styles.stackItem}><Code size={48} className={styles.stackIcon} /><span>Supabase</span></div>
                <div className={styles.stackItem}><Code size={48} className={styles.stackIcon} /><span>Cloudflare</span></div>
            </div>
            </section>
        </div>
      </main>
      
      <IctFooter />
    </div>
  );
};

export default IctHome;
