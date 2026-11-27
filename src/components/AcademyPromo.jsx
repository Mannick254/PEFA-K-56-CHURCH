import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  GraduationCap, 
  Heart, 
  MessageCircle, 
  ChevronRight, 
  BookOpen 
} from 'lucide-react';
import styles from '../styles/AcademyPromo.modern.module.css';

const CARD_DATA = {
  academy: {
    title: 'PEFA Fiftysix Academy',
    description: 'An integral part of our church community, providing quality, Christ-centered education from playgroup to grade six. Committed to academic excellence and spiritual growth.',
    link: '/academy',
    linkText: 'Explore the Academy',
    icon: GraduationCap,
    tag: 'Christ-Centered Education',
  },
  give: {
    title: 'Support Our Mission',
    description: 'Your generosity fuels our work. Partner with us in making a difference in children and families across our community.',
    link: '/give',
    linkText: 'Give Online',
    icon: Heart,
    tag: 'Empowering Impact',
  },
  connect: {
    title: 'Get in Touch',
    description: 'We are here for you. Connect with our ministry teams for prayer, mentorship, questions, or a warm chat.',
    link: '/contact',
    linkText: 'Contact Us',
    icon: MessageCircle,
    tag: 'Active Fellowship',
  },
};

const PromoArticle = ({ card, index }) => {
  const Icon = card.icon;
  return (
    <motion.div
      className={styles.promoArticleRow}
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.08, duration: 0.3 }}
    >
      <div className={`${styles.promoIconBadge} ${styles[card.type]}`}>
        <Icon size={24} />
      </div>
      <div className={styles.promoArticleBody}>
        <div className={styles.promoMetaRow}>
          <span className={styles.promoTopicTag}>{card.tag}</span>
        </div>
        <h3 className={styles.promoArticleTitle}>{card.title}</h3>
        <p className={styles.promoArticleExcerpt}>{card.description}</p>
        <Link to={card.link} className={styles.promoReadMoreLink}>
          <span>{card.linkText}</span>
          <ChevronRight size={14} />
        </Link>
      </div>
    </motion.div>
  );
};

const AcademyPromo = () => {
  const location = useLocation();
  const { pathname } = location;

  const cards = Object.keys(CARD_DATA)
    .map(key => ({ ...CARD_DATA[key], type: key }))
    .filter(card => {
      if (card.type === 'academy' && pathname.startsWith('/academy')) return false;
      if (card.type === 'give' && pathname === '/give') return false;
      if (card.type === 'connect' && pathname === '/contact') return false;
      return true;
    });

  return (
    <section className={styles.promoSection}>
      <div className={styles.container}>
        <div className={styles.promoLayoutGrid}>
          <motion.div
            className={styles.promoHeaderSide}
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
          >
            <div className={styles.promoCategoryBadge}>
              <GraduationCap size={14} className={styles.promoBadgeIcon} />
              <span>SPECIAL FEATURE | EDUCATION SPOTLIGHT</span>
            </div>
            <h2 className={styles.promoMainTitle}>
              Discover Our <span className={styles.promoHighlight}>Community Pillars</span>
            </h2>
            <p className={styles.promoSubtext}>
              Beyond our Sunday service, our vibrant community is built on key pillars that empower, educate, and connect us. Explore the core missions that define our church family.
            </p>
            <Link to="/academy" className={styles.promoExploreBtn}>
              <span>Explore PEFA Academy</span>
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          <div className={styles.promoListSide}>
            {cards.map((card, index) => (
              <PromoArticle key={card.type} card={card} index={index} />
            ))}
            <div className={styles.promoMobileActionWrapper}>
              <Link to="/academy" className={styles.promoMobileBtn}>
                <BookOpen size={16} />
                <span>Discover Our Missions</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AcademyPromo;
