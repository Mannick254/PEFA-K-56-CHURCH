import React from 'react';
import { Users, Megaphone, UserPlus, ArrowRight, Plus, DollarSign } from 'lucide-react';
import styles from '../../../styles/academy/AdminDashboard.module.css';

const Dashboard = ({ counts = {}, onNavigate, onOpenModal }) => {
  const cards = [
    {
      key: 'admissions',
      title: 'Admissions',
      description: 'View and manage all registered students in the academy.',
      count: counts.admissions,
      countLabel: 'Students',
      Icon: Users,
      cta: 'View Students',
      action: () => onNavigate('admissions'),
      type: 'navigate',
      accent: '#2563eb',
      accentSoft: 'rgba(37, 99, 235, 0.1)',
    },
    {
      key: 'finance',
      title: 'Finance',
      description: 'View student financial records, including fees and balances.',
      Icon: DollarSign,
      cta: 'View Finances',
      action: () => onNavigate('finance'),
      type: 'navigate',
      accent: '#16a34a', 
      accentSoft: 'rgba(22, 163, 74, 0.1)',
    },
    {
      key: 'register-student',
      title: 'Register Student',
      description: 'Enroll a new student into the academy records.',
      Icon: UserPlus,
      cta: 'Register Student',
      action: () => onOpenModal('student'),
      type: 'action',
      accent: '#0d9488',
      accentSoft: 'rgba(13, 148, 136, 0.1)',
    },
    {
      key: 'register-teacher',
      title: 'Register Teacher',
      description: 'Onboard a new teacher with portal access.',
      Icon: UserPlus,
      cta: 'Register Teacher',
      action: () => onOpenModal('teacher'),
      type: 'action',
      accent: '#4f46e5',
      accentSoft: 'rgba(79, 70, 229, 0.1)',
    },
    {
      key: 'notices',
      title: 'Notices',
      description: 'Broadcast announcements to all academy members.',
      count: counts.notices,
      countLabel: 'Active',
      Icon: Megaphone,
      cta: 'Manage Notices',
      action: () => onNavigate('notices'),
      type: 'navigate',
      accent: '#d97706',
      accentSoft: 'rgba(217, 119, 6, 0.1)',
    },
  ];

  return (
    <section className={styles.grid} aria-label="Admin Overview">
      {cards.map((card) => {
        const IconComponent = card.Icon;
        const hasCount = typeof card.count === 'number';

        return (
          <article
            key={card.key}
            className={styles.card}
            style={{
              '--card-accent': card.accent,
              '--card-accent-soft': card.accentSoft,
            }}
          >
            <div className={styles.cardTopBar} aria-hidden="true" />

            <div className={styles.cardHeader}>
              <div className={styles.iconWrapper} aria-hidden="true">
                <IconComponent size={22} strokeWidth={2.1} />
              </div>

              {hasCount && (
                <div className={styles.statBadge}>
                  <span className={styles.count}>{card.count}</span>
                  {card.countLabel && (
                    <span className={styles.countLabel}>{card.countLabel}</span>
                  )}
                </div>
              )}
            </div>

            <div className={styles.cardBody}>
              <h3 className={styles.cardTitle}>{card.title}</h3>
              <p className={styles.cardDescription}>{card.description}</p>
            </div>

            <button
              type="button"
              onClick={card.action}
              className={`${styles.ctaButton} ${styles[card.type] || ''}`}
            >
              <span>{card.cta}</span>
              {card.type === 'navigate' ? (
                <ArrowRight size={16} strokeWidth={2.2} className={styles.buttonIcon} />
              ) : (
                <Plus size={16} strokeWidth={2.2} className={styles.buttonIcon} />
              )}
            </button>
          </article>
        );
      })}
    </section>
  );
};

export default Dashboard;
