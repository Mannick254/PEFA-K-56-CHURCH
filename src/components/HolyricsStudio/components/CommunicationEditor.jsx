import React, { useState, useEffect } from 'react';
import styles from './CommunicationEditor.module.css';

const CommunicationEditor = ({ initialData, onSave, onClose }) => {
  const [mode, setMode] = useState('announcement');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [alertType, setAlertType] = useState('info');

  useEffect(() => {
    if (initialData) {
      setMode(initialData.mode || 'announcement');
      setTitle(initialData.title || '');
      setBody(initialData.body || '');
      setAlertType(initialData.alertType || 'info');
    }
  }, [initialData]);

  if (!initialData) return null;

  const handleSave = () => {
    onSave({
      mode,
      title,
      body,
      alertType,
    });
    onClose();
  };
  
  const getTitle = () => {
    if (initialData?.id) {
       return `Edit ${mode.charAt(0).toUpperCase() + mode.slice(1)}`;
    }
    return `${mode.charAt(0).toUpperCase() + mode.slice(1)} Composer`;
  }

  return (
    <div className={styles.editorOverlay}>
      <div className={styles.editorContainer}>
        <div className={styles.editorHeader}>
          <h2>{getTitle()}</h2>
          <button onClick={onClose} className={styles.closeButton}>&times;</button>
        </div>
        <div className={styles.editorBody}>
          {mode === 'presentation' && (
            <input
              type="text"
              placeholder="Presentation Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={styles.inputField}
            />
          )}
          <textarea
            placeholder={mode === 'presentation' ? "Presentation Body..." : "Message..."}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={styles.textareaField}
            rows={mode === 'presentation' ? 10 : 3}
          />
          {mode === 'alert' && (
            <div className={styles.alertOptions}>
              <label>Alert Type:</label>
              <select value={alertType} onChange={(e) => setAlertType(e.target.value)}>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="danger">Danger</option>
              </select>
            </div>
          )}
        </div>
        <div className={styles.editorFooter}>
          <button onClick={handleSave} className={styles.sendButton}>
            {initialData?.id ? 'Update & Send' : 'Save & Send'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommunicationEditor;
