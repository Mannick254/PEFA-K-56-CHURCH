import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import styles from '../styles/JesusLessons.module.css';
import Seo from '../components/Seo';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Share2,
  Check,
  Volume2,
  Sparkles,
} from 'lucide-react';

const getReadTime = (text = '') => {
  const wpm = 180;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / wpm));
};

const formatParagraphs = (rawText = '') => {
  const cleaned = rawText.replace(/[#*_`~>]/g, '').trim();
  if (!cleaned) return [];
  return cleaned
    .split(/\n\s*\n|\r\n\s*\r\n/)
    .map((block) => block.trim())
    .filter(Boolean);
};

const LessonReader = () => {
  const { slug } = useParams();
  const [lesson, setLesson] = useState(null);
  const [relatedLessons, setRelatedLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadLesson = async () => {
      setLoading(true);
      setError(null);
      setLesson(null);

      try {
        const { data, error: fetchError } = await supabase
          .from('jesus_lessons')
          .select('*')
          .order('created_at', { ascending: false });

        if (fetchError) throw fetchError;
        if (!isMounted) return;

        const rows = data || [];
        const matched =
          rows.find((item) => String(item.id) === slug) || null;

        setLesson(matched);

        if (matched) {
          const matchedCategory = matched.category || matched.topic || 'Teachings';
          const others = rows.filter((item) => item.id !== matched.id);
          const sameCategory = others.filter(
            (item) => (item.category || item.topic || 'Teachings') === matchedCategory
          );
          const pool = sameCategory.length > 0 ? sameCategory : others;
          setRelatedLessons(pool.slice(0, 3));
        } else {
          setRelatedLessons([]);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to load lesson.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadLesson();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const paragraphs = useMemo(
    () => formatParagraphs(lesson?.message || ''),
    [lesson?.message]
  );

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/lessons/${slug || ''}`;
  }, [slug]);

  const handleShare = async () => {
    if (!lesson) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: lesson.lesson_title,
          text: `Read this lesson: ${lesson.lesson_title}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard copy if share sheet is dismissed
      }
    }

    if (navigator.clipboard && shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    }
  };

  return (
    <article className={styles.editorialContainer}>
      <Seo
        title={
          lesson
            ? `${lesson.lesson_title} | Lessons from Jesus`
            : 'Lesson Reader | Lessons from Jesus'
        }
        description={
          lesson?.message
            ? `${formatParagraphs(lesson.message)[0]?.slice(0, 155) || ''}...`
            : 'Read spiritual lessons, parables, and scripture insights from Jesus Christ.'
        }
      />

      <div className={styles.innerWrapper}>
        <div className={styles.readerTopNav}>
          <Link to="/lessons" className={styles.backLink}>
            <ArrowLeft size={16} />
            <span>Back to All Lessons</span>
          </Link>

          {lesson && (
            <button
              type="button"
              onClick={handleShare}
              className={styles.shareBtn}
              aria-label="Share lesson"
            >
              {copied ? <Check size={16} /> : <Share2 size={16} />}
              <span>{copied ? 'Link Copied' : 'Share'}</span>
            </button>
          )}
        </div>

        {loading && (
          <div className={styles.skeletonContainer}>
            <div className={styles.skeletonLead} />
          </div>
        )}

        {!loading && error && (
          <div className={styles.errorBox}>
            <p>Unable to load this lesson right now. ({error})</p>
          </div>
        )}

        {!loading && !error && !lesson && (
          <div className={styles.emptyState}>
            <Sparkles size={32} />
            <h2>Lesson not found</h2>
            <p>This teaching may have moved or the link may be incomplete.</p>
            <Link to="/lessons" className={styles.readLink}>
              Browse All Lessons
            </Link>
          </div>
        )}

        {!loading && !error && lesson && (
          <>
            <header className={styles.readerHeader}>
              <div className={styles.metaRow}>
                <span className={styles.leadTag}>
                  <BookOpen size={14} />{' '}
                  {lesson.category || lesson.topic || 'Teachings'}
                </span>
                <span className={styles.readTime}>
                  <Clock size={14} /> {getReadTime(lesson.message || '')} min read
                </span>
                {lesson.created_at && (
                  <span className={styles.readTime}>
                    {new Date(lesson.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                )}
              </div>

              <h1>{lesson.lesson_title}</h1>

              {lesson.scripture_reference && (
                <div className={styles.scriptureTag}>
                  Scripture Reference: {lesson.scripture_reference}
                </div>
              )}
            </header>

            {lesson.image_url && (
              <div className={styles.readerHeroImage}>
                <img
                  src={lesson.image_url}
                  alt={lesson.lesson_title}
                />
              </div>
            )}

            {(lesson.has_audio || lesson.audio_url) && lesson.audio_url && (
              <div className={styles.audioPlayerBox}>
                <div className={styles.audioBadge}>
                  <Volume2 size={16} />
                  <span>Audio Teaching</span>
                </div>
                <audio controls preload="metadata" src={lesson.audio_url}>
                  Your browser does not support audio playback.
                </audio>
              </div>
            )}

            <div className={styles.readerBody}>
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))
              ) : (
                <p>{lesson.message}</p>
              )}
            </div>

            {relatedLessons.length > 0 && (
              <section className={styles.gridSection}>
                <div className={styles.sectionDivider}>
                  <h3>Continue Reading</h3>
                  <div className={styles.rule} />
                </div>

                <div className={styles.lessonsGrid}>
                  {relatedLessons.map((item) => (
                    <Link
                      to={`/lessons/${item.id}`}
                      key={item.id}
                      className={styles.lessonCard}
                    >
                      <div className={styles.cardContent}>
                        <div className={styles.cardMeta}>
                          <span>
                            <Clock size={12} /> {getReadTime(item.message || '')} min
                          </span>
                          {item.scripture_reference && (
                            <span className={styles.miniReference}>
                              {item.scripture_reference}
                            </span>
                          )}
                        </div>
                        <h3>{item.lesson_title}</h3>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </article>
  );
};

export default LessonReader;
