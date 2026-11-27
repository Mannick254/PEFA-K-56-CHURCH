import React from 'react';
import styles from './Alert.module.css';

const Alert = ({ alert, onClose }) => {
  if (!alert) return null;

  return (
    <div className={`${styles.alertContainer} ${styles[alert.type]}`}>
      <div className={styles.alertContent}>
        <p>{alert.text}</p>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default Alert;