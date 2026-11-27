import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, Film, Sparkles, Search, Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGalleryMedia } from '../../hooks/useGalleryMedia';
import GalleryLightbox from '../GalleryLightbox';
import styles from '../../styles/K56.module.css';

const CATEGORIES = [
  'All',
  'Events',
  'Sunday Service',
  'Special Programs',
  'Outreach',
  'Kids & Youth',
  'Workshops',
  'Community',
  'Behind the Scenes',
  'Testimonies',
];

const K56VerticalVideoCard = ({ video, index, onSelect }) => {
  const [orientation, setOrientation] = useState('portrait');
  const shouldAutoPlay = index === 0;

  const handleMetadata = (e) => {
    const { videoWidth, videoHeight } = e.target;
    if (!videoWidth || !videoHeight) return;
    setOrientation(videoWidth < videoHeight ? 'portrait' : 'landscape');
  };

  return (
    <button
      type="button"
      className={styles.ajVerticalStage}
      onClick={() => onSelect(video)}
      aria-label={`Open video: ${video.caption || 'Gallery video'}`}
    >
      <video
        src={video.image_url}
        muted
        loop={shouldAutoPlay}
        playsInline
        autoPlay={shouldAutoPlay}
        preload={shouldAutoPlay ? 'auto' : 'metadata'}
        className={`${styles.ajVerticalVideo} ${
          orientation === 'landscape' ? styles.ajContainFit : styles.ajCoverFit
        }`}
        onLoadedMetadata={handleMetadata}
      />

      <div className={styles.ajTopGradient} />

      <div className={styles.ajTopBar}>
        <span className={styles.ajLiveTag}>
          {shouldAutoPlay ? 'AUTOPLAY' : `0${index + 1}`}
        </span>
        {video.category && (
          <span className={styles.ajCategoryPill}>{video.category}</span>
        )}
      </div>

      <div className={styles.ajCenterBadge} aria-hidden="true">
        <Film size={18} />
      </div>

      <div className={styles.ajLowerThird}>
        <h4 className={styles.ajHeadline}>{video.caption || 'Untitled Video'}</h4>
      </div>
    </button>
  );
};

const K56Gallery = ({ limit }) => {
  const {
    media,
    filteredMedia,
    images,
    videos,
    isLoading,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    getVisuallySimilar,
  } = useGalleryMedia(limit);

  const [selectedItem, setSelectedItem] = useState(null);

  const visuallySimilarItems = useMemo(
    () => getVisuallySimilar(selectedItem),
    [selectedItem, getVisuallySimilar]
  );

  if (isLoading) {
    return (
      <section className={styles.gallerySection}>
        <div className={styles.container}>
          <div className={styles.imageMasonry}>
            {[...Array(limit || 10)].map((_, i) => (
              <div key={i} className={`${styles.skeletonCard} ${styles.pulse}`} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.gallerySection}>
      <div className={styles.container}>
        {/* Header Bar */}
        <header className={styles.galleryHeader}>
          <div className={styles.headerTitleGroup}>
            <div className={styles.headerBadge}>
              <Cpu size={12} className={styles.aiIcon} /> Powered by pefak56 Visual AI
            </div>
            <h2 className={styles.title}>
              K56 Media <span className={styles.subtitleInline}>— Moments & Milestones</span>
            </h2>
          </div>

          <div className={styles.headerControls}>
            <div className={styles.searchBarWrapper}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="AI Natural Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
                aria-label="Search gallery media"
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearch}
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Category Filter Bar */}
        <div className={styles.filterWrapper}>
          <div className={styles.filterBar} role="tablist" aria-label="Media categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.filterBtn} ${activeCategory === cat ? styles.active : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
                {activeCategory === cat && (
                  <motion.div layoutId="activeTab" className={styles.activeUnderline} />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Vertical Videos Section (5 per row on desktop, only first video autoplays) */}
        {videos.length > 0 && (
          <div className={styles.mediaSection}>
            <div className={styles.sectionHeaderCompact}>
              <h3 className={styles.sectionTitle}>Featured Videos</h3>
              <span className={styles.ajFormatLabel}>9:16 Vertical Feed</span>
            </div>

            <div className={styles.ajVerticalGrid}>
              {videos.map((video, index) => (
                <K56VerticalVideoCard
                  key={video.id}
                  video={video}
                  index={index}
                  onSelect={setSelectedItem}
                />
              ))}
            </div>
          </div>
        )}

        {/* Images Section (Boundary-free natural scale flow) */}
        {images.length > 0 && (
          <div className={styles.mediaSection}>
            <div className={styles.sectionHeaderCompact}>
              <h3 className={styles.sectionTitle}>Gallery Images</h3>
            </div>

            <div className={styles.imageMasonry}>
              <AnimatePresence mode="popLayout">
                {images.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.2 }}
                    className={styles.imageTile}
                    onClick={() => setSelectedItem(item)}
                  >
                    <img
                      src={item.image_url}
                      alt={item.caption || 'K56 Gallery photo'}
                      loading="lazy"
                      className={styles.naturalImage}
                    />
                    <span className={styles.aiBadge}>
                      <Sparkles size={11} /> {item.ai_quality_score}% Match
                    </span>
                    <span className={styles.tileCaptionBar}>
                      <span className={styles.tag}>{item.category}</span>
                      <span className={styles.captionText}>{item.caption}</span>
                    </span>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Empty State */}
        {images.length === 0 && videos.length === 0 && !isLoading && (
          <div className={styles.noResults}>
            <h3>No media found.</h3>
            <p>Try adjusting your search or category filters.</p>
          </div>
        )}

        {/* View All Link */}
        {limit && media.length > limit && (
          <div className={styles.viewAllContainer}>
            <Link to="/k56-gallery" className={styles.viewAllButton}>
              Explore Full Gallery
              <ChevronRight size={16} />
            </Link>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <GalleryLightbox
        selectedItem={selectedItem}
        filteredMedia={filteredMedia}
        visuallySimilarItems={visuallySimilarItems}
        onClose={() => setSelectedItem(null)}
        onSelect={(item) => setSelectedItem(item)}
      />
    </section>
  );
};

export default K56Gallery;