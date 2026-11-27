import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../styles/ServiceAdvert.module.css';
import { Camera, Film, Users, Zap } from 'lucide-react';

const services = [
  {
    title: 'Live Streaming',
    description: 'High-quality, multi-platform live streams of our services and events.',
    icon: <Camera />,
    color: '#c92127'
  },
  {
    title: 'Media Production',
    description: 'Professional video editing, graphics, and promotional materials.',
    icon: <Film />,
    color: '#1a73e8'
  },
  {
    title: 'Community Platform',
    description: 'An exclusive online space for our members to connect and grow.',
    icon: <Users />,
    color: '#34a853'
  },
  {
    title: 'Digital Outreach',
    description: 'Spreading the gospel through our website, social media, and more.',
    icon: <Zap />,
    color: '#fbbc05'
  }
];

const ServiceAdvert = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % services.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.advertContainer}>
        <AnimatePresence mode='wait'>
            <motion.div
                key={current}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.5 }}
                className={styles.slide}
            >
                <div className={styles.icon} style={{ color: services[current].color }}>
                    {services[current].icon}
                </div>
                <div className={styles.content}>
                    <h3 className={styles.title}>{services[current].title}</h3>
                    <p className={styles.description}>{services[current].description}</p>
                </div>
            </motion.div>
        </AnimatePresence>
        <div className={styles.dots}>
        {services.map((_, index) => (
          <span
            key={index}
            className={`${styles.dot} ${current === index ? styles.activeDot : ''}`}
            onClick={() => setCurrent(index)}
          />
        ))}
      </div>
    </div>
  );
};

export default ServiceAdvert;
