import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { getOptimizedImageUrl } from '../image-optimization';
import { ArrowLeft, BookOpen, Clock, Share2, Copy, Check, Bookmark, Type } from 'lucide-react';
import { motion, useScroll, useSpring } from 'framer-motion';
import styles from '../styles/ChurchReader.module.css';
import readerStyles from '../styles/SermonReader.module.css';
import Seo from '../components/Seo';
import MarkdownDisplay from '../components/MarkdownDisplay';
import FeaturedSection from '../components/sections/FeaturedSection';

const getYoutubeId = (url) => {
    if (!url) return null;
    try {
        const urlObj = new URL(url);
        if (urlObj.hostname === 'youtu.be') {
            return urlObj.pathname.slice(1);
        }
        if (urlObj.hostname === 'www.youtube.com' || urlObj.hostname === 'youtube.com') {
            return urlObj.searchParams.get('v');
        }
    } catch (e) {
        console.error('Invalid URL:', e);
        return null;
    }
    return null;
};

const ChurchImportanceReader = () => {
  const { titleSlug } = useParams();
  const navigate = useNavigate();
  const [point, setPoint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [fontSize, setFontSize] = useState(22);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchPoint = async () => {
      if (!titleSlug) return;
      try {
        setLoading(true);
        setNotFound(false);
        
        const { data, error: fetchError } = await supabase
          .from('church_importance')
          .select('*')
          .eq('title_slug', titleSlug)
          .single(); // Fetch a single record

        if (fetchError) {
          if (fetchError.code === 'PGRST116') { // PostgREST error for no rows found
            setNotFound(true);
          } else {
            throw fetchError;
          }
        } else if (data) {
          setPoint({
            ...data,
            imageUrl: getOptimizedImageUrl(data.image_url, { width: 1200, quality: 90 })
          });
        } else {
            setNotFound(true);
        }
      } catch (err) {
        console.error('Error fetching church point:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPoint();
  }, [titleSlug]);

  const readingTime = useMemo(() => {
    if (!point?.message) return 1;
    const words = point.message.trim().split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  }, [point]);

  const handleBack = () => navigate('/#church-importance');
  
  if (loading) {
    return (
      <div className={styles.loaderContainer}>
        <div className={styles.spinner} aria-hidden="true" />
        <p>Loading story...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className={styles.errorContainer}>
        <Seo title="Content Not Found" />
        <h2>Content Not Found</h2>
        <p>The article you are looking for does not exist or has been moved.</p>
        <button onClick={handleBack} className={styles.backButton}>
          Return Home
        </button>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className={styles.errorContainer}>
        <Seo title="Error" />
        <h2>Unable to load article</h2>
        <p>{error}</p>
        <button onClick={handleBack} className={styles.backButton}>
          Return Home
        </button>
      </div>
    );
  }

  if (!point) return null;

  const videoId = getYoutubeId(point.video_url);

  return (
    <div className={styles.pageWrapper}>
      <Seo title={point.title} description={point.message.substring(0, 160)} url={`/church-importance-reader/${point.title_slug}`} />

      <motion.div className={styles.progressBar} style={{ scaleX }} />

      <nav className={styles.navHeader}>
        <div className={styles.navContent}>
          <button onClick={handleBack} className={styles.iconButton} aria-label="Go back">
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>

          <div className={readerStyles.fontControls} style={{ margin: '0 auto'}}>
            <button 
                onClick={() => setFontSize(prev => Math.min(prev + 2, 32))} 
                title="Increase text size"
                disabled={fontSize >= 32}
                className={readerStyles.fontBtn}
            >
                <Type size={15} /><span className={readerStyles.controlSign}>+</span>
            </button>
            <span className={readerStyles.fontSizeIndicator}>{fontSize}px</span>
            <button 
                onClick={() => setFontSize(prev => Math.max(prev - 2, 16))} 
                title="Decrease text size"
                disabled={fontSize <= 16}
                className={readerStyles.fontBtn}
            >
                <Type size={12} /><span className={readerStyles.controlSign}>-</span>
            </button>
          </div>
        </div>
      </nav>

      <main className={readerStyles.sermonArticle}>
        <motion.header
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className={styles.articleHeader}>
          <div className={styles.kicker}>
            <span className={styles.kickerCategory}>SPIRITUAL GROWTH</span>
            <span className={styles.kickerDivider}>|</span>
            <span className={styles.kickerSub}>EXAMINING FAITH</span>
          </div>

          <h1 className={styles.title}>{point.title}</h1>

          <div className={styles.bylineRow}>
            <div className={styles.metaItem}>
              <Clock size={15} />
              <span>{readingTime} min read</span>
            </div>
            <span className={styles.dotSeparator}>•</span>
            <div className={styles.metaItem}>
              <BookOpen size={15} />
              <span>Church Importance Series</span>
            </div>
          </div>
        </motion.header>

        {videoId ? (
            <div className={styles.videoWrapper}>
                <iframe
                    src={`https://www.youtube.com/embed/${videoId}`}
                    title={point.title}
                    allowFullScreen
                    loading="lazy"
                />
            </div>
        ) : point.imageUrl && (
          <motion.figure
            className={styles.heroImageWrapper}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
          >
            <img src={point.imageUrl} alt={point.title} className={styles.heroImage} />
            <figcaption className={styles.imageCaption}>
              {point.title} — Exploring the foundational role of faith communities.
            </figcaption>
          </motion.figure>
        )}

        <motion.article
          className={`${styles.articleBody} ${readerStyles.sermonBody}`}
          style={{ fontSize: `${fontSize}px` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <MarkdownDisplay markdown={point.message} />
        </motion.article>

        <footer className={styles.articleFooter}>
        </footer>
        
        <FeaturedSection currentPointId={point.id} />
      </main>
    </div>
  );
};

export default ChurchImportanceReader;
