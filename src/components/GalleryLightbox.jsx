import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize2,
  Minimize2,
  X,
  Share2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Check,
  Film,
  Image as ImageIcon,
  Cpu,
  Layers,
} from 'lucide-react';
import styles from '../styles/GL.module.css';

const formatItemDate = (dateValue) => {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const GalleryLightbox = ({
  selectedItem,
  filteredMedia = [],
  visuallySimilarItems = [],
  onClose,
  onSelect,
}) => {
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortraitMedia, setIsPortraitMedia] = useState(false);
  const lightboxRef = useRef(null);
  const copyTimerRef = useRef(null);

  const currentIndex = selectedItem
    ? filteredMedia.findIndex((item) => item.id === selectedItem.id)
    : -1;

  const nextItem = useCallback(
    (e) => {
      e?.stopPropagation();
      if (currentIndex === -1 || filteredMedia.length === 0) return;
      const nextIndex = (currentIndex + 1) % filteredMedia.length;
      onSelect(filteredMedia[nextIndex]);
    },
    [currentIndex, filteredMedia, onSelect]
  );

  const prevItem = useCallback(
    (e) => {
      e?.stopPropagation();
      if (currentIndex === -1 || filteredMedia.length === 0) return;
      const prevIndex = (currentIndex - 1 + filteredMedia.length) % filteredMedia.length;
      onSelect(filteredMedia[prevIndex]);
    },
    [currentIndex, filteredMedia, onSelect]
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!selectedItem) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') nextItem(e);
      if (e.key === 'ArrowLeft') prevItem(e);
      if (e.key === 'Escape' && !document.fullscreenElement) onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem, nextItem, prevItem, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      lightboxRef.current?.requestFullscreen?.().catch((err) => console.error(err));
    } else {
      document.exitFullscreen?.().catch((err) => console.error(err));
    }
  }, []);

  const handleShare = useCallback(async (item) => {
    if (!item?.image_url) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'K56 Gallery',
          text: item.caption || 'K56 Media Asset',
          url: item.image_url,
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.error(err);
      }
    }

    try {
      await navigator.clipboard?.writeText(item.image_url);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
    }
  }, []);

  const handleMediaLoad = useCallback((width, height) => {
    if (!width || !height) return;
    setIsPortraitMedia(width < height);
  }, []);

  const formattedDate = formatItemDate(selectedItem?.created_at);

  return (
    <AnimatePresence>
      {selectedItem && (
        <motion.div
          ref={lightboxRef}
          className={styles.lightbox}
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.caption || 'Media Lightbox'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className={styles.lightboxBackdrop}
            onClick={onClose}
            aria-label="Close lightbox backdrop"
          />

          <motion.div
            className={styles.lightboxContent}
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Left Media Stage */}
            <div className={styles.mainImageArea}>
              <div
                className={`${styles.mediaFrame} ${
                  isPortraitMedia ? styles.portraitFrame : styles.landscapeFrame
                }`}
              >
                <AnimatePresence mode="wait">
                  {selectedItem.media_type === 'video' ? (
                    <motion.video
                      key={selectedItem.id}
                      src={selectedItem.image_url}
                      controls
                      autoPlay
                      muted
                      playsInline
                      preload="metadata"
                      onLoadedMetadata={(e) =>
                        handleMediaLoad(e.target.videoWidth, e.target.videoHeight)
                      }
                      className={styles.lightboxMedia}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    />
                  ) : (
                    <motion.img
                      key={selectedItem.id}
                      src={selectedItem.image_url}
                      alt={selectedItem.caption || 'Gallery Image'}
                      onLoad={(e) =>
                        handleMediaLoad(e.target.naturalWidth, e.target.naturalHeight)
                      }
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.2 }}
                      className={styles.lightboxMedia}
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.2}
                      onDragEnd={(e, { offset }) => {
                        if (offset.x < -60) nextItem();
                        if (offset.x > 60) prevItem();
                      }}
                    />
                  )}
                </AnimatePresence>
              </div>

              {/* Floating Navigation Controls */}
              {filteredMedia.length > 1 && (
                <>
                  <button
                    type="button"
                    className={`${styles.navBtn} ${styles.prevBtn}`}
                    onClick={prevItem}
                    aria-label="Previous media item"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.navBtn} ${styles.nextBtn}`}
                    onClick={nextItem}
                    aria-label="Next media item"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}

              <div className={styles.mediaTopBar}>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className={styles.toolBtn}
                  title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                >
                  {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={onClose}
                  aria-label="Close Lightbox"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Right Information Sidebar */}
            <aside className={styles.infoSidebar}>
              <div className={styles.infoHead}>
                <div className={styles.topMetaRow}>
                  {currentIndex !== -1 && (
                    <span className={styles.imageCounter}>
                      {currentIndex + 1} / {filteredMedia.length}
                    </span>
                  )}
                  {selectedItem.category && (
                    <span className={styles.categoryBadge}>{selectedItem.category}</span>
                  )}
                </div>

                <h3 className={styles.lightboxTitle}>
                  {selectedItem.caption || 'Untitled Asset'}
                </h3>

                <div className={styles.lightboxMeta}>
                  {formattedDate && (
                    <div className={styles.metaBadge}>
                      <Calendar size={13} /> {formattedDate}
                    </div>
                  )}
                  <div className={styles.metaBadge}>
                    {selectedItem.media_type === 'video' ? (
                      <Film size={13} />
                    ) : (
                      <ImageIcon size={13} />
                    )}{' '}
                    {selectedItem.media_type}
                  </div>
                </div>
              </div>

              {/* AI Vision Analysis Section */}
              {(selectedItem.ai_quality_score !== undefined ||
                selectedItem.ai_tags?.length > 0) && (
                <div className={styles.cnnAnalysisBox}>
                  <div className={styles.cnnBoxHeader}>
                    <Cpu size={14} className={styles.aiIcon} />
                    <span>AI Vision Analysis</span>
                  </div>
                  {selectedItem.ai_quality_score !== undefined && (
                    <p className={styles.confidenceScore}>
                      Confidence: <strong>{selectedItem.ai_quality_score}%</strong>
                    </p>
                  )}
                  {selectedItem.ai_tags?.length > 0 && (
                    <div className={styles.tagPills}>
                      {selectedItem.ai_tags.map((tag, idx) => (
                        <span key={`${tag}-${idx}`} className={styles.aiPill}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Visually Similar Grid */}
              {visuallySimilarItems.length > 0 && (
                <div className={styles.similarSection}>
                  <div className={styles.sectionTitleRow}>
                    <Layers size={14} />
                    <h4>Visually Similar</h4>
                  </div>
                  <div className={styles.similarGrid}>
                    {visuallySimilarItems.map((simItem) => (
                      <button
                        key={simItem.id}
                        type="button"
                        className={styles.similarThumb}
                        onClick={() => {
                          const targetItem =
                            filteredMedia.find((m) => m.id === simItem.id) || simItem;
                          onSelect(targetItem);
                        }}
                      >
                        <img
                          src={simItem.image_url}
                          alt={simItem.caption || 'Similar item'}
                        />
                        {simItem.similarityScore !== undefined && (
                          <span className={styles.simScore}>
                            {Math.round(simItem.similarityScore * 100)}% Match
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom Actions */}
              <div className={styles.lightboxActions}>
                <a
                  href={selectedItem.image_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className={styles.actionBtn}
                >
                  <Download size={15} /> Download
                </a>
                <button
                  type="button"
                  onClick={() => handleShare(selectedItem)}
                  className={styles.actionBtnPrimary}
                >
                  {copied ? <Check size={15} /> : <Share2 size={15} />}
                  {copied ? 'Copied!' : 'Share'}
                </button>
              </div>
            </aside>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GalleryLightbox;