import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../supabaseClient';
import styles from '../../styles/A.Admin.module.css';

const INITIAL_CONTENT = {
  title: '',
  subtitle: '',
  our_story_title: '',
  our_story_p1: '',
  our_story_p2: '',
  our_mission_title: '',
  our_mission_p1: '',
  digital_age_p1: '',
  bible_context: '',
  join_us_title: '',
  join_us_p1: '',
};

const SECTIONS = [
  { id: 'sec-identity', label: 'Header' },
  { id: 'sec-story', label: 'Our Story' },
  { id: 'sec-mission', label: 'Mission' },
  { id: 'sec-digital', label: 'Digital & Bible' },
  { id: 'sec-join', label: 'Join Us' },
];

const AboutAdmin = () => {
  const [aboutContent, setAboutContent] = useState(INITIAL_CONTENT);
  const [recordId, setRecordId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    fetchAboutContent();
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchAboutContent = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('about_us')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (!isMountedRef.current) return;

      if (data) {
        setAboutContent({ ...INITIAL_CONTENT, ...data });
        setRecordId(data.id ?? null);
      } else {
        setAboutContent(INITIAL_CONTENT);
        setRecordId(null);
      }
      setIsDirty(false);
    } catch (err) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : 'Could not fetch about content.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAboutContent((prev) => ({
      ...prev,
      [name]: value,
    }));
    setIsDirty(true);
    if (statusMessage) setStatusMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setStatusMessage('');

    const payload = {
      title: aboutContent.title,
      subtitle: aboutContent.subtitle,
      our_story_title: aboutContent.our_story_title,
      our_story_p1: aboutContent.our_story_p1,
      our_story_p2: aboutContent.our_story_p2,
      our_mission_title: aboutContent.our_mission_title,
      our_mission_p1: aboutContent.our_mission_p1,
      digital_age_p1: aboutContent.digital_age_p1,
      bible_context: aboutContent.bible_context,
      join_us_title: aboutContent.join_us_title,
      join_us_p1: aboutContent.join_us_p1,
    };

    try {
      const { error: submitError } = recordId
        ? await supabase.from('about_us').update(payload).eq('id', recordId)
        : await supabase.from('about_us').insert([payload]).select();

      if (submitError) throw submitError;

      if (isMountedRef.current) {
        setIsDirty(false);
        setStatusMessage('About Us page content saved.');
      }
      await fetchAboutContent();
    } catch (err) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to save changes.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  if (isLoading) {
    return (
      <div className={styles.card}>
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBlock} />
        <div className={styles.skeletonBlock} />
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div>
            <span className={styles.eyebrow}>PUBLIC CONTENT • ABOUT PAGE</span>
            <h2 className={styles.title}>Edit About Us Page</h2>
          </div>
          <span
            className={`${styles.stateBadge} ${
              isDirty ? styles.stateDirty : styles.stateSynced
            }`}
          >
            {isDirty ? 'Unsaved edits' : recordId ? 'Published' : 'New entry'}
          </span>
        </div>

        <nav className={styles.jumpNav} aria-label="Form sections">
          {SECTIONS.map((sec) => (
            <a key={sec.id} href={`#${sec.id}`} className={styles.jumpChip}>
              {sec.label}
            </a>
          ))}
        </nav>

        {error && (
          <div className={styles.alertError} role="alert">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className={styles.alertSuccess} role="status">
            {statusMessage}
          </div>
        )}
      </header>

      <form onSubmit={handleSubmit} className={styles.form}>
        <fieldset id="sec-identity" className={styles.sectionCard}>
          <legend className={styles.sectionLegend}>Page Header</legend>
          <div className={styles.fieldGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="title" className={styles.label}>
                Main Title
              </label>
              <textarea
                id="title"
                name="title"
                required
                rows={2}
                value={aboutContent.title || ''}
                onChange={handleChange}
                placeholder="Enter main page heading"
                className={styles.textarea}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="subtitle" className={styles.label}>
                Subtitle
              </label>
              <textarea
                id="subtitle"
                name="subtitle"
                rows={2}
                value={aboutContent.subtitle || ''}
                onChange={handleChange}
                placeholder="Enter concise introductory subtitle"
                className={styles.textarea}
              />
            </div>
          </div>
        </fieldset>

        <fieldset id="sec-story" className={styles.sectionCard}>
          <legend className={styles.sectionLegend}>Our Story</legend>
          <div className={styles.fieldGroup}>
            <label htmlFor="our_story_title" className={styles.label}>
              Story Title
            </label>
            <textarea
              id="our_story_title"
              name="our_story_title"
              rows={2}
              value={aboutContent.our_story_title || ''}
              onChange={handleChange}
              placeholder="Our Story section heading"
              className={styles.textarea}
            />
          </div>

          <div className={styles.fieldGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="our_story_p1" className={styles.label}>
                Story Paragraph 1 <span className={styles.mdTag}>Markdown</span>
              </label>
              <textarea
                id="our_story_p1"
                name="our_story_p1"
                rows={4}
                value={aboutContent.our_story_p1 || ''}
                onChange={handleChange}
                placeholder="Opening history paragraph..."
                className={styles.textarea}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="our_story_p2" className={styles.label}>
                Story Paragraph 2 <span className={styles.mdTag}>Markdown</span>
              </label>
              <textarea
                id="our_story_p2"
                name="our_story_p2"
                rows={4}
                value={aboutContent.our_story_p2 || ''}
                onChange={handleChange}
                placeholder="Continuation of church story..."
                className={styles.textarea}
              />
            </div>
          </div>
        </fieldset>

        <fieldset id="sec-mission" className={styles.sectionCard}>
          <legend className={styles.sectionLegend}>Our Mission</legend>
          <div className={styles.fieldGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="our_mission_title" className={styles.label}>
                Mission Title
              </label>
              <textarea
                id="our_mission_title"
                name="our_mission_title"
                rows={2}
                value={aboutContent.our_mission_title || ''}
                onChange={handleChange}
                placeholder="Our Mission heading"
                className={styles.textarea}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="our_mission_p1" className={styles.label}>
                Mission Statement <span className={styles.mdTag}>Markdown</span>
              </label>
              <textarea
                id="our_mission_p1"
                name="our_mission_p1"
                rows={4}
                value={aboutContent.our_mission_p1 || ''}
                onChange={handleChange}
                placeholder="Core mission paragraph..."
                className={styles.textarea}
              />
            </div>
          </div>
        </fieldset>

        <fieldset id="sec-digital" className={styles.sectionCard}>
          <legend className={styles.sectionLegend}>Digital Age & Bible Context</legend>
          <div className={styles.fieldGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="digital_age_p1" className={styles.label}>
                Digital Age Paragraph <span className={styles.mdTag}>Markdown</span>
              </label>
              <textarea
                id="digital_age_p1"
                name="digital_age_p1"
                rows={4}
                value={aboutContent.digital_age_p1 || ''}
                onChange={handleChange}
                placeholder="Ministry in the digital age..."
                className={styles.textarea}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="bible_context" className={styles.label}>
                Bible Context <span className={styles.mdTag}>Markdown</span>
              </label>
              <textarea
                id="bible_context"
                name="bible_context"
                rows={4}
                value={aboutContent.bible_context || ''}
                onChange={handleChange}
                placeholder="Scriptural anchor or context..."
                className={styles.textarea}
              />
            </div>
          </div>
        </fieldset>

        <fieldset id="sec-join" className={styles.sectionCard}>
          <legend className={styles.sectionLegend}>Join Us</legend>
          <div className={styles.fieldGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="join_us_title" className={styles.label}>
                Join Us Title
              </label>
              <textarea
                id="join_us_title"
                name="join_us_title"
                rows={2}
                value={aboutContent.join_us_title || ''}
                onChange={handleChange}
                placeholder="Call-to-action heading"
                className={styles.textarea}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="join_us_p1" className={styles.label}>
                Join Us Paragraph <span className={styles.mdTag}>Markdown</span>
              </label>
              <textarea
                id="join_us_p1"
                name="join_us_p1"
                rows={4}
                value={aboutContent.join_us_p1 || ''}
                onChange={handleChange}
                placeholder="Invitation for visitors and members..."
                className={styles.textarea}
              />
            </div>
          </div>
        </fieldset>

        <div className={styles.stickyFooter}>
          <span className={styles.footerHint}>
            {isDirty ? 'You have unsaved changes.' : 'All changes synced.'}
          </span>
          <button
            type="submit"
            disabled={isSaving}
            className={styles.submitBtn}
          >
            {isSaving
              ? 'Saving...'
              : recordId
              ? 'Save Changes'
              : 'Create Content'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AboutAdmin;