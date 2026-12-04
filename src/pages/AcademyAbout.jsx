import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import styles from '../styles/AcademyAbout.module.css';
import AcademyNavbar from '../components/AcademyNavbar';
import AcademyFooter from '../components/AcademyFooter';
import Breadcrumb from '../components/Breadcrumb';

const CORE_VALUES = [
  {
    title: 'Faith',
    description:
      'Upholding our Christian beliefs and biblical foundation in every aspect of school life.',
    accent: '#1d4ed8',
  },
  {
    title: 'Excellence',
    description:
      'Striving for the highest standards in academics, discipline, and spiritual development.',
    accent: '#0f766e',
  },
  {
    title: 'Integrity',
    description:
      'Promoting honesty, mutual respect, and personal accountability in every learner.',
    accent: '#b45309',
  },
  {
    title: 'Service',
    description:
      'Cultivating humility and a heart of active service toward church, family, and society.',
    accent: '#4338ca',
  },
  {
    title: 'Community',
    description:
      'Fostering a safe, supportive, and nurturing environment where every child thrives.',
    accent: '#047857',
  },
];

const PILLARS = [
  {
    label: 'Curriculum & Growth',
    value: 'Government-Approved Curriculum',
    detail:
      'Structured classroom instruction supporting academic learning, character formation, and individual talents.',
  },
  {
    label: 'Christian Heritage',
    value: 'PEFA Kawangware 56',
    detail:
      'Rooted in Christ-centered values, faith formation, and connection with PEFA Kawangware 56.',
  },
  {
    label: 'School Environment',
    value: 'Safe & Supportive Care',
    detail:
      'Dedicated teachers nurturing learners in a caring school community along Macharia Road.',
  },
];

const ACADEMIC_PROGRAMS = [
  {
    program: 'Playgroup & Preschool',
    scope: 'Early Years Foundation',
    summary:
      'A fun, safe, and engaging early learning introduction designed to spark curiosity and a love for education in young learners.',
  },
  {
    program: 'Lower & Upper Primary',
    scope: 'Playgroup up to Grade 6',
    summary:
      'Comprehensive primary instruction building strong foundations in core subjects while nurturing individual talents and interests.',
  },
];

const AcademyAbout = () => {
  const breadcrumbPaths = [
    { name: 'Home', path: '/' },
    { name: 'Academy', path: '/academy' },
    { name: 'About', path: '/academy/about' },
  ];

  return (
    <div className={styles.academyAboutPage}>
      <Seo
        title="About PEFA Fiftysix Academy - Our Mission, Vision, and Values"
        description="Learn about the mission, vision, core values, and academic programs (Playgroup to Grade 6) of PEFA Fiftysix Academy in Kawangware 56, Nairobi."
        keywords="PEFA Fiftysix Academy, PEFA Kawangware 56, about us, Christian education, mission, vision, core values, playgroup, preschool, primary school, grade 6"
        url="/academy/about"
        type="website"
      />

      <AcademyNavbar />
      <Breadcrumb paths={breadcrumbPaths} />

      <main className={styles.container}>
        {/* Hero Intro */}
        <header className={styles.hero}>
          <span className={styles.eyebrow}>PEFA FiftySix • Christian School in Nairobi</span>
          <h1 className={styles.heroTitle}>About PEFA Fiftysix Academy</h1>
          <p className={styles.heroSubtitle}>
            Nurturing minds, building character, and fostering spiritual growth so learners are
            equipped for a bright future.
          </p>
        </header>

        {/* Pillars Strip */}
        <section className={styles.pillarsGrid} aria-label="Academy Highlights">
          {PILLARS.map((pillar) => (
            <div key={pillar.label} className={styles.pillarCard}>
              <span className={styles.pillarLabel}>{pillar.label}</span>
              <strong className={styles.pillarValue}>{pillar.value}</strong>
              <p className={styles.pillarDetail}>{pillar.detail}</p>
            </div>
          ))}
        </section>

        {/* Mission & Vision Bento */}
        <section className={styles.missionVisionGrid} aria-label="Mission and Vision">
          <article className={`${styles.glassCard} ${styles.missionCard}`}>
            <div className={styles.cardHeader}>
              <span className={styles.iconBadge} aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                </svg>
              </span>
              <span className={styles.cardTag}>Purpose</span>
            </div>
            <h2 className={styles.cardTitle}>Our Mission</h2>
            <p className={styles.cardBody}>
              To provide a Christ-centered education that equips students for a life of purpose,
              leadership, and service in their communities and the world.
            </p>
          </article>

          <article className={`${styles.glassCard} ${styles.visionCard}`}>
            <div className={styles.cardHeader}>
              <span className={`${styles.iconBadge} ${styles.iconBadgeTeal}`} aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
              <span className={`${styles.cardTag} ${styles.cardTagTeal}`}>Direction</span>
            </div>
            <h2 className={styles.cardTitle}>Our Vision</h2>
            <p className={styles.cardBody}>
              To be a leading Christian educational institution, recognized for producing graduates
              who are not only academically excellent but also spiritually mature and socially
              responsible citizens.
            </p>
          </article>
        </section>

        {/* Core Values Section */}
        <section className={styles.valuesSection} aria-labelledby="core-values-heading">
          <div className={styles.sectionHeadingGroup}>
            <span className={styles.sectionEyebrow}>What Guides Us</span>
            <h2 id="core-values-heading" className={styles.sectionTitle}>Our Core Values</h2>
            <p className={styles.sectionLead}>
              Five foundational principles that shape daily classroom culture, student character,
              and school life.
            </p>
          </div>

          <div className={styles.valuesGrid}>
            {CORE_VALUES.map((item, index) => (
              <article
                key={item.title}
                className={styles.valueCard}
                style={{ '--value-accent': item.accent }}
              >
                <div className={styles.valueTopRow}>
                  <span className={styles.valueNumber}>0{index + 1}</span>
                  <span className={styles.valueDot} aria-hidden="true" />
                </div>
                <h3 className={styles.valueTitle}>{item.title}</h3>
                <p className={styles.valueDescription}>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Academic Programs Section */}
        <section className={styles.valuesSection} aria-labelledby="academic-programs-heading">
          <div className={styles.sectionHeadingGroup}>
            <span className={styles.sectionEyebrow}>Academics</span>
            <h2 id="academic-programs-heading" className={styles.sectionTitle}>
              Our Academic Programs
            </h2>
            <p className={styles.sectionLead}>
              Programs from Playgroup and Preschool through Lower and Upper Primary up to Grade 6.
            </p>
          </div>

          <div className={styles.missionVisionGrid}>
            {ACADEMIC_PROGRAMS.map((item) => (
              <article key={item.program} className={styles.glassCard}>
                <div className={styles.cardHeader}>
                  <span className={styles.cardTag}>{item.scope}</span>
                </div>
                <h3 className={styles.cardTitle}>{item.program}</h3>
                <p className={styles.cardBody}>{item.summary}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Light CTA Banner */}
        <section className={styles.ctaBanner} aria-label="Next Steps">
          <div className={styles.ctaText}>
            <h2 className={styles.ctaTitle}>Partner With Us in Your Child’s Journey</h2>
            <p className={styles.ctaSubtitle}>
              Explore our admissions process or visit PEFA Fiftysix Academy along Macharia Road,
              Kawangware 56.
            </p>
          </div>
          <div className={styles.ctaActions}>
            <Link to="/academy/admissions" className={styles.primaryBtn}>
              Explore Admissions
            </Link>
            <Link to="/academy/contact" className={styles.secondaryBtn}>
              Contact the School
            </Link>
          </div>
        </section>
      </main>

      <AcademyFooter />
    </div>
  );
};

export default AcademyAbout;