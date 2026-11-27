import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Search, Calendar, User, PlayCircle, BookOpen, ArrowRight, Video, Flame, TrendingUp, Clock, Globe } from 'lucide-react';
import styles from '../styles/Sermons.module.css';
import JesusLessons from '../components/JesusLessons';
import Seo from '../components/Seo';

// Helper function to convert a title to a URL-friendly slug
const toSlug = (title) => {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/ /g, '-')
    .replace(/[^\w-]+/g, '');
};

const Sermons = () => {
  const [sermons, setSermons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [playingId, setPlayingId] = useState(null);

  useEffect(() => {
    fetchSermons();
  }, []);

  const fetchSermons = async () => {
    try {
      const { data, error } = await supabase
        .from('sermons')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;
      setSermons(data || []);
    } catch (err) {
      console.error("Error fetching sermons:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredSermons = useMemo(() => {
    return sermons.filter((s) =>
      s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.preacher.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [sermons, searchTerm]);

  const isSearching = searchTerm.trim().length > 0;
  const featuredSermon = !isSearching && filteredSermons.length > 0 ? filteredSermons[0] : null;
  const relatedSermons = !isSearching && filteredSermons.length > 1 ? filteredSermons.slice(1, 9) : [];
  const mainSermons = !isSearching ? filteredSermons.slice(9) : filteredSermons;

  if (loading) return (
    <div className={styles.loaderContainer}>
      <div className={styles.spinner}></div>
      <p>Loading Sermons...</p>
    </div>
  );

  return (
    <div className={styles.container}>
      <Seo 
        title="Sermons | PEFA Kawangware 56" 
        description="Watch and read sermons from PEFA Kawangware 56."
        url="/sermons"
        type="website"
      />
      
      

      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.brandBadge}>
            <Globe size={13} /> PEFA K56
          </div>
          <h1 className={styles.pageTitle}>Sermons</h1>
          <p className={styles.subtitle}>Find sermons by title, preacher, or topic.</p>
          <div className={styles.searchWrapper}>
            <Search className={styles.searchIcon} size={18} />
            <input
              type="text"
              placeholder="Search sermons..."
              className={styles.searchInput}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </header>

      {featuredSermon && (
        <section className={styles.leadSection}>
          <LeadCard 
            sermon={featuredSermon} 
            isPlaying={playingId === featuredSermon.id}
            onPlay={() => setPlayingId(featuredSermon.id)}
          />
        </section>
      )}

      <div className={styles.mainLayout}>
        {/* Main Grid */}
        <div className={styles.gridSection}>
          {!isSearching && mainSermons.length > 0 && (
            <div className={styles.sectionHeader}>
              <Flame size={18} className={styles.sectionIcon} />
              <h2>LATEST SERMONS</h2>
            </div>
          )}

          <main className={styles.sermonsGrid}>
            {mainSermons.map((sermon) => (
              <WireCard 
                key={sermon.id} 
                sermon={sermon} 
                isPlaying={playingId === sermon.id}
                onPlay={() => setPlayingId(sermon.id)}
              />
            ))}
          </main>
        </div>

        {!isSearching && relatedSermons.length > 0 && (
          <aside className={styles.sidebar}>
            <div className={styles.sidebarHeader}>
              <TrendingUp size={18} className={styles.sidebarIcon} />
              <h3>Related Sermons</h3>
            </div>
            <div className={styles.sideCardsContainer}>
              {relatedSermons.map((sermon) => (
                <OpinionCard 
                  key={sermon.id} 
                  sermon={sermon}
                  isPlaying={playingId === sermon.id}
                  onPlay={() => setPlayingId(sermon.id)}
                />
              ))}
            </div>
          </aside>
        )}
      </div>

      {filteredSermons.length === 0 && (
        <div className={styles.emptyState}>
          <BookOpen size={48} />
          <p>No sermons found matching "{searchTerm}"</p>
          <button onClick={() => setSearchTerm('')} className={styles.resetBtn}>Clear Filter</button>
        </div>
      )}
      
      <JesusLessons />
    </div>
  );
};

const LeadCard = ({ sermon, isPlaying, onPlay }) => {
  const videoId = getYoutubeId(sermon.video_url);
  const videoThumbnail = videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
  const imageToDisplay = sermon.image_url || videoThumbnail;
  const content = sermon.content || '';

  return (
    <article className={styles.bigCard}>
      <div className={styles.bigMediaContainer}>
        <div className={`${styles.wireTag} ${styles.leadTag}`}>
          {videoId ? <><Video size={13} /> FEATURED SERMON</> : <><BookOpen size={13} /> ARTICLE</>}
        </div>

        {isPlaying && videoId ? (
          <iframe
            className={styles.videoPlayer}
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={sermon.title}
          ></iframe>
        ) : (
          <div className={styles.thumbnailWrapper} onClick={videoId ? onPlay : undefined}>
            <img 
              src={imageToDisplay || '/placeholder-sermon.jpg'} 
              alt={sermon.title} 
              className={styles.bigThumbnail}
              style={{ aspectRatio: '16 / 9', objectFit: 'cover' }}
            />
            <div className={styles.mediaOverlay}>
              {videoId && (
                <div className={styles.bigPlayButton}>
                  <PlayCircle size={64} strokeWidth={1.5} />
                  <span>WATCH NOW</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className={styles.bigCardBody}>
        <div className={styles.metaHeader}>
          <span className={styles.preacher}><User size={14} /> {sermon.preacher}</span>
          <span className={styles.metaDivider}>•</span>
          <span className={styles.date}>
            <Calendar size={14} /> 
            {new Date(sermon.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        <Link to={`/sermons/${toSlug(sermon.title)}`} className={styles.headlineLink}>
          <h1 className={styles.bigHeadline}>{sermon.title}</h1>
        </Link>
        
        <div className={styles.bigExcerpt}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {content.length > 240 ? `${content.substring(0, 240)}...` : content}
          </ReactMarkdown>
        </div>

        <div className={styles.bigCardFooter}>
          <Link to={`/sermons/${toSlug(sermon.title)}`} className={styles.readStoryLink}>
            READ MORE <ArrowRight size={16} />
          </Link>
          {videoId && !isPlaying && (
            <button onClick={onPlay} className={styles.cnnWatchBtn}>
              <PlayCircle size={16} /> Watch
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

const WireCard = ({ sermon, isPlaying, onPlay }) => {
  const videoId = getYoutubeId(sermon.video_url);
  const videoThumbnail = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null;
  const imageToDisplay = sermon.image_url || videoThumbnail;
  const content = sermon.content || '';

  return (
    <article className={styles.wireCard}>
      <div className={styles.mediaContainer}>
        <div className={styles.wireTag}>
          {videoId ? <><Video size={11} /> VIDEO</> : <><BookOpen size={11} /> ARTICLE</>}
        </div>

        {isPlaying && videoId ? (
          <iframe
            className={styles.thumbnail}
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={sermon.title}
          ></iframe>
        ) : (
          <div className={styles.thumbnailWrapper} onClick={videoId ? onPlay : undefined}>
            <img src={imageToDisplay || '/placeholder-sermon.jpg'} alt={sermon.title} className={styles.thumbnail} />
            <div className={styles.mediaOverlay}>
              {videoId && <PlayCircle size={44} className={styles.playIcon} />}
            </div>
          </div>
        )}
      </div>

      <div className={styles.cardBody}>
        <div className={styles.metaHeader}>
          <span className={styles.preacher}><User size={12} /> {sermon.preacher}</span>
          <span className={styles.metaDivider}>•</span>
          <span className={styles.date}>
            <Calendar size={12} /> 
            {new Date(sermon.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>

        <Link to={`/sermons/${toSlug(sermon.title)}`} className={styles.headlineLink}>
          <h2 className={styles.headline}>{sermon.title}</h2>
        </Link>
        
        <div className={styles.excerpt}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {content.length > 120 ? `${content.substring(0, 120)}...` : content}
          </ReactMarkdown>
        </div>

        <div className={styles.cardFooter}>
          <Link to={`/sermons/${toSlug(sermon.title)}`} className={styles.readStoryLink}>
            Read <ArrowRight size={14} />
          </Link>
          {videoId && !isPlaying && (
            <button onClick={onPlay} className={styles.cnnWatchBtn}>
              <PlayCircle size={14} /> Watch
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

const OpinionCard = ({ sermon, isPlaying, onPlay }) => {
  const videoId = getYoutubeId(sermon.video_url);
  const videoThumbnail = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null;
  const imageToDisplay = sermon.image_url || videoThumbnail;

  return (
    <div className={styles.sideCard}>
      {imageToDisplay && (
        <div className={styles.sideMediaWrapper} onClick={videoId ? onPlay : undefined}>
          <img src={imageToDisplay} alt={sermon.title} className={styles.sideThumbnail} style={{ aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: '50%' }} />
          {videoId && (
            <div className={styles.sidePlayOverlay}>
              <PlayCircle size={20} />
            </div>
          )}
        </div>
      )}
      <div className={styles.sideContent}>
        <span className={styles.sidePreacher}><User size={11} /> {sermon.preacher}</span>
        <Link to={`/sermons/${toSlug(sermon.title)}`} className={styles.sideHeadlineLink}>
          <h4 className={styles.sideHeadline}>{sermon.title}</h4>
        </Link>
        <span className={styles.sideDate}>
          <Clock size={11} /> {new Date(sermon.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </span>
      </div>
    </div>
  );
};

// Utility function for Youtube URL parsing
const getYoutubeId = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

export default Sermons;
