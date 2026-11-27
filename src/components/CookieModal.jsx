import React, { useState, useEffect } from 'react';
import styles from '../styles/CookieModal.module.css';

const DEFAULT_CATEGORIES = {
  necessary: true, // Always required and enabled
  analytics: false,
  marketing: false,
  preferences: false,
};

const CookieModal = () => {
  const [showModal, setShowModal] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [preferences, setPreferences] = useState(DEFAULT_CATEGORIES);

  useEffect(() => {
    const savedConsent = localStorage.getItem('cookieConsent');

    if (!savedConsent) {
      setShowModal(true);
    } else {
      try {
        const parsed = JSON.parse(savedConsent);
        if (parsed && typeof parsed === 'object') {
          setPreferences((prev) => ({ ...prev, ...parsed }));
        }
      } catch (e) {
        if (savedConsent === 'false') {
          setPreferences({
            ...DEFAULT_CATEGORIES,
            analytics: false,
            marketing: false,
            preferences: false,
          });
        }
      }
    }

    const handleReopen = () => {
      setShowModal(true);
      setShowDetails(true);
    };

    window.addEventListener('open-cookie-settings', handleReopen);
    return () => window.removeEventListener('open-cookie-settings', handleReopen);
  }, []);

  const saveConsent = (consentData) => {
    localStorage.setItem('cookieConsent', JSON.stringify(consentData));
    localStorage.setItem('cookieConsentTimestamp', new Date().toISOString());
    setPreferences(consentData);
    setShowModal(false);
    setShowDetails(false);

    window.dispatchEvent(
      new CustomEvent('cookieConsentUpdated', { detail: consentData })
    );
  };

  const handleAcceptAll = () => {
    saveConsent({
      necessary: true,
      analytics: true,
      marketing: true,
      preferences: true,
    });
  };

  const handleDeclineAll = () => {
    saveConsent({
      necessary: true,
      analytics: false,
      marketing: false,
      preferences: false,
    });
  };

  const handleSavePreferences = () => {
    saveConsent(preferences);
  };

  const handleToggleCategory = (category) => {
    if (category === 'necessary') return;
    setPreferences((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  if (!showModal) {
    return null;
  }

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-modal-title"
      aria-describedby="cookie-modal-description"
    >
      <div className={styles.card}>
        {/* Top Editorial Kicker Bar */}
        <div className={styles.kickerBar}>
          <span className={styles.kickerBadge}>PRIVACY NOTICE</span>
          <span className={styles.kickerSub}>DATA &amp; COOKIE GOVERNANCE</span>
        </div>

        {/* Header Section */}
        <div className={styles.header}>
          <div className={styles.iconBadge} aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="square"
              strokeLinejoin="miter"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <div className={styles.headerText}>
            <h2 id="cookie-modal-title" className={styles.title}>
              We Value Your Privacy
            </h2>
            <p className={styles.subtitle}>
              Manage your consent settings or accept default editorial preferences.
            </p>
          </div>
        </div>

        {/* Description Body */}
        <p id="cookie-modal-description" className={styles.message}>
          We use cookies to ensure core site delivery, measure readership analytics, and remember regional preferences. Selecting{' '}
          <strong>Accept All</strong> enables all categories. Read our{' '}
          <a
            href="/privacy"
            className={styles.link}
            target="_parent"
            rel="noopener noreferrer"
          >
            Privacy Policy &rarr;
          </a>
        </p>

        {/* Detailed Preferences View */}
        {showDetails && (
          <div className={styles.preferencesContainer}>
            {/* Necessary Cookies */}
            <div className={styles.categoryRow}>
              <div className={styles.categoryInfo}>
                <div className={styles.categoryHeader}>
                  <span className={styles.categoryTitle}>Strictly Necessary</span>
                  <span className={styles.requiredTag}>ALWAYS ACTIVE</span>
                </div>
                <span className={styles.categoryDesc}>
                  Essential for security, navigation, and core site functionality.
                </span>
              </div>
              <label className={`${styles.switch} ${styles.disabled}`} aria-label="Strictly Necessary Cookies">
                <input type="checkbox" checked disabled readOnly />
                <span className={styles.slider}></span>
              </label>
            </div>

            {/* Analytics Cookies */}
            <div className={styles.categoryRow}>
              <div className={styles.categoryInfo}>
                <span className={styles.categoryTitle}>Analytics &amp; Telemetry</span>
                <span className={styles.categoryDesc}>
                  Measures readership and page performance anonymously.
                </span>
              </div>
              <label className={styles.switch} aria-label="Analytics Cookies">
                <input
                  type="checkbox"
                  checked={preferences.analytics}
                  onChange={() => handleToggleCategory('analytics')}
                />
                <span className={styles.slider}></span>
              </label>
            </div>

            {/* Marketing Cookies */}
            <div className={styles.categoryRow}>
              <div className={styles.categoryInfo}>
                <span className={styles.categoryTitle}>Outreach &amp; Media</span>
                <span className={styles.categoryDesc}>
                  Supports embedded broadcast media and campaign attribution.
                </span>
              </div>
              <label className={styles.switch} aria-label="Marketing Cookies">
                <input
                  type="checkbox"
                  checked={preferences.marketing}
                  onChange={() => handleToggleCategory('marketing')}
                />
                <span className={styles.slider}></span>
              </label>
            </div>

            {/* Preferences Cookies */}
            <div className={styles.categoryRow}>
              <div className={styles.categoryInfo}>
                <span className={styles.categoryTitle}>Regional Preferences</span>
                <span className={styles.categoryDesc}>
                  Retains language, playback, and display configurations.
                </span>
              </div>
              <label className={styles.switch} aria-label="Preferences Cookies">
                <input
                  type="checkbox"
                  checked={preferences.preferences}
                  onChange={() => handleToggleCategory('preferences')}
                />
                <span className={styles.slider}></span>
              </label>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className={styles.actions}>
          {!showDetails ? (
            <>
              <button
                type="button"
                onClick={handleAcceptAll}
                className={`${styles.btn} ${styles.primaryBtn}`}
              >
                Accept All
              </button>
              <button
                type="button"
                onClick={handleDeclineAll}
                className={`${styles.btn} ${styles.secondaryBtn}`}
              >
                Reject Non-Essential
              </button>
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className={`${styles.btn} ${styles.outlineBtn}`}
              >
                Customize
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSavePreferences}
                className={`${styles.btn} ${styles.primaryBtn}`}
              >
                Save Preferences
              </button>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className={`${styles.btn} ${styles.outlineBtn}`}
              >
                Back
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CookieModal;