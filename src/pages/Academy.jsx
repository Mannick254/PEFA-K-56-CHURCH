import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import styles from '../styles/Academy.module.css';
import AcademyNavbar from '../components/AcademyNavbar';
import AcademyFooter from '../components/AcademyFooter';
import { ArrowRight, ChevronRight, Shield, Star, Users } from '../icons.js';

const IMAGES = {
  classroom: 'https://i.ibb.co/4RFxyMHV/Gemini-Generated-Image-ae0fwwae0fwwae0f.png',
  assembly: 'https://i.ibb.co/C5BJN6qF/Gemini-Generated-Image-ae0fwwae0fwwae0f-1.png',
  playing: 'https://i.ibb.co/Ldc5D9bS/Gemini-Generated-Image-ae0fwwae0fwwae0f-2.png',
  activities: 'https://i.ibb.co/rn6fZDv/470134962-122128318094474773-4670327429593940445-n.jpg',
};

const SLIDES = [
  {
    src: IMAGES.classroom,
    alt: 'Uniformed pupils actively learning together in the classroom',
    label: 'Classroom Learning',
  },
  {
    src: IMAGES.assembly,
    alt: 'Uniformed students gathered during morning school assembly',
    label: 'Morning Assembly',
  },
  {
    src: IMAGES.playing,
    alt: 'Uniformed children playing joyfully outdoors',
    label: 'Outdoor Play',
  },
  {
    src: IMAGES.activities,
    alt: 'Learners in uniform gathered with their teacher at PEFA Fiftysix Academy',
    label: 'School Community',
  },
];

const TYPING_PHRASES = [
  'Nurturing young minds, building Christ-centered character, and laying a strong academic foundation.',
  'Guiding learners from playgroup through Grade 6 with faith, discipline, and joyful discovery.',
  'Where every child is known, encouraged, and equipped to grow in wisdom and grace.',
];

const TypewriterText = ({ phrases, typingSpeed = 42, deletingSpeed = 22, pauseDuration = 2600 }) => {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentPhrase = phrases[phraseIndex] || '';
    let timeout;

    if (!isDeleting && charIndex < currentPhrase.length) {
      timeout = setTimeout(() => {
        setCharIndex((prev) => prev + 1);
      }, typingSpeed);
    } else if (!isDeleting && charIndex === currentPhrase.length) {
      timeout = setTimeout(() => {
        setIsDeleting(true);
      }, pauseDuration);
    } else if (isDeleting && charIndex > 0) {
      timeout = setTimeout(() => {
        setCharIndex((prev) => prev - 1);
      }, deletingSpeed);
    } else if (isDeleting && charIndex === 0) {
      setIsDeleting(false);
      setPhraseIndex((prev) => (prev + 1) % phrases.length);
    }

    return () => clearTimeout(timeout);
  }, [charIndex, isDeleting, phraseIndex, phrases, typingSpeed, deletingSpeed, pauseDuration]);

  const currentPhrase = phrases[phraseIndex] || '';

  return (
    <span className={styles.typewriterWrap}>
      <span>{currentPhrase.slice(0, charIndex)}</span>
      <span className={styles.cursor} aria-hidden="true">
        |
      </span>
    </span>
  );
};

const Academy = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]');
    if (!elements.length) return undefined;

    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.setAttribute('data-revealed', 'true'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', 'true');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handlePrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % SLIDES.length);
  };

  const pillars = [
    {
      title: 'Christian Character & Faith',
      description:
        'Rooted in biblical values, integrity, kindness, and service that shape everyday conduct.',
      Icon: Star,
    },
    {
      title: 'Approved National Curriculum',
      description:
        'Structured learning aligned with Kenya’s approved curriculum from early years through Grade 6.',
      Icon: Shield,
    },
    {
      title: 'Dedicated Mentors',
      description:
        'Supportive teachers who know each child’s pace, strengths, and learning needs.',
      Icon: Users,
    },
  ];

  const programs = [
    {
      badge: 'Early Years',
      title: 'Playgroup & Preschool',
      description:
        'A warm, safe, and playful start that builds language, motor skills, curiosity, and confidence in young learners.',
      src: IMAGES.playing,
      alt: 'Young learners in school uniform enjoying outdoor play at PEFA Fiftysix Academy',
      to: '/academy/academics',
      cta: 'Explore Early Years',
    },
    {
      badge: 'Primary School',
      title: 'Lower & Upper Primary (Up to Grade 6)',
      description:
        'Strong foundations in literacy, numeracy, environmental discovery, and personal responsibility for steady growth.',
      src: IMAGES.classroom,
      alt: 'Primary school pupils in uniform engaged in a classroom lesson',
      to: '/academy/admissions',
      cta: 'Check Admissions',
    },
  ];

  const campusMoments = [
    {
      title: 'Engaged Classroom Learning',
      caption: 'Interactive lessons that encourage curiosity, participation, and academic confidence.',
      src: IMAGES.classroom,
      alt: 'Uniformed pupils actively participating during a classroom lesson',
      featured: true,
    },
    {
      title: 'Morning Assembly & Devotion',
      caption: 'Starting the day together in prayer, worship, and shared school values.',
      src: IMAGES.assembly,
      alt: 'Uniformed students gathered neatly during morning school assembly',
    },
    {
      title: 'Active Outdoor Play',
      caption: 'Safe, supervised playground time that builds friendships, teamwork, and coordination.',
      src: IMAGES.playing,
      alt: 'Uniformed children smiling and playing together outdoors',
    },
    {
      title: 'Creative & Co-Curricular Growth',
      caption: 'Hands-on art, music, sports, and practical activities beyond the textbook.',
      src: IMAGES.activities,
      alt: 'Learners in uniform gathered with their teacher at PEFA Fiftysix Academy',
    },
  ];

  return (
    <div className={styles.academyPage}>
      <Seo
        title="PEFA Fiftysix Academy - Christian School in Kenya"
        description="Discover PEFA Fiftysix Academy, a Christian school in Kenya offering a nurturing, faith-centered environment and an approved curriculum from playgroup to Grade 6."
        keywords="PEFA Fiftysix Academy, Christian school, education in Kenya, primary school, playgroup, preschool, spiritual education, character building"
        url="/academy"
        type="website"
      />

      <AcademyNavbar />

      <header
        className={styles.hero}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        aria-roledescription="carousel"
        aria-label="PEFA Fiftysix Academy highlights slideshow"
      >
        <div className={styles.slideshowViewport}>
          {SLIDES.map((slide, index) => (
            <div
              key={slide.label}
              className={`${styles.slide} ${index === activeSlide ? styles.slideActive : ''}`}
              aria-hidden={index !== activeSlide}
            >
              <img src={slide.src} alt={slide.alt} className={styles.slideImg} />
            </div>
          ))}
        </div>
        <div className={styles.heroOverlay} />

        <div className={styles.heroInner}>
          <div className={styles.heroContent}>
            <span className={styles.heroEyebrow}>Playgroup to Grade 6</span>
            <h1 className={styles.heroTitle}>PEFA Fiftysix Academy</h1>
            <p className={styles.heroSubtitle} aria-live="polite">
              <TypewriterText phrases={TYPING_PHRASES} />
            </p>
            <div className={styles.heroActions}>
              <Link to="/academy/admissions" className={styles.primaryCta}>
                <span>Apply for Admissions</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/academy/academics" className={styles.secondaryCta}>
                <span>Explore Academics</span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <div className={styles.slideControls}>
          <button
            type="button"
            onClick={handlePrevSlide}
            className={`${styles.slideBtn} ${styles.slidePrev}`}
            aria-label="Previous slide"
          >
            &#8249;
          </button>
          <div className={styles.slideDots} role="tablist" aria-label="Choose slide">
            {SLIDES.map((slide, index) => (
              <button
                key={slide.label}
                type="button"
                role="tab"
                aria-selected={index === activeSlide}
                aria-label={`Show ${slide.label}`}
                onClick={() => setActiveSlide(index)}
                className={`${styles.slideDot} ${index === activeSlide ? styles.slideDotActive : ''}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleNextSlide}
            className={`${styles.slideBtn} ${styles.slideNext}`}
            aria-label="Next slide"
          >
            &#8250;
          </button>
        </div>
      </header>

      <main className={styles.container}>
        <section className={styles.intro} aria-labelledby="welcome-heading" data-reveal>
          <h2 id="welcome-heading">A Caring Place Where Every Child Can Grow</h2>
          <p>
            At PEFA Fiftysix Academy, children learn in an encouraging, faith-grounded environment where academic
            progress and moral character grow together. Following the government-approved curriculum, our teachers
            guide learners from their earliest classroom steps through Grade 6.
          </p>

          <div className={styles.pillarsGrid}>
            {pillars.map(({ title, description, Icon }, idx) => (
              <article
                key={title}
                className={styles.pillarCard}
                style={{ '--stagger': `${idx * 90}ms` }}
                data-reveal
              >
                <div className={styles.pillarIcon} aria-hidden="true">
                  <Icon size={20} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.campusLife} aria-labelledby="campus-life-heading" data-reveal>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Life at PEFA Fiftysix</span>
            <h2 id="campus-life-heading">Learning, Worship &amp; Play Every Day</h2>
            <p className={styles.progressNote}>
              A glimpse into daily school life—from focused classroom instruction and morning assembly to joyful playground moments.
            </p>
          </div>

          <div className={styles.galleryGrid}>
            {campusMoments.map((moment, idx) => (
              <figure
                key={moment.title}
                className={`${styles.galleryCard} ${moment.featured ? styles.galleryFeatured : ''}`}
                style={{ '--stagger': `${idx * 85}ms` }}
                data-reveal
              >
                <div className={styles.galleryMedia}>
                  <img
                    src={moment.src}
                    alt={moment.alt}
                    loading="lazy"
                    className={styles.galleryImg}
                  />
                </div>
                <figcaption className={styles.galleryCaption}>
                  <h3>{moment.title}</h3>
                  <p>{moment.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className={styles.aboutFeature} aria-label="About PEFA Fiftysix Academy" data-reveal>
          <div className={styles.aboutContent}>
            <h2>Guided by Purpose &amp; Faith</h2>
            <p>
              See our vision, mission, and core values shaping daily life at PEFA Fiftysix Academy.
            </p>
          </div>
          <Link to="/academy/about" className={styles.aboutLink}>
            <span>About Us</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>

        <section className={styles.programs} aria-labelledby="programs-heading" data-reveal>
          <div className={styles.sectionHeader}>
            <h2 id="programs-heading">Our Academic Programs</h2>
            <p className={styles.progressNote}>
              Serving learners from playgroup up to Grade 6 with age-appropriate guidance and steady progression.
            </p>
          </div>

          <div className={styles.programGrid}>
            {programs.map((program, idx) => (
              <article
                key={program.title}
                className={styles.programCard}
                style={{ '--stagger': `${idx * 100}ms` }}
                data-reveal
              >
                <div className={styles.programMedia}>
                  <img
                    src={program.src}
                    alt={program.alt}
                    loading="lazy"
                    className={styles.programImg}
                  />
                </div>
                <div className={styles.programBody}>
                  <span className={styles.programBadge}>{program.badge}</span>
                  <h3>{program.title}</h3>
                  <p>{program.description}</p>
                  <Link to={program.to} className={styles.cardLink}>
                    <span>{program.cta}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.ctaBand} aria-label="Next steps for parents" data-reveal>
          <div className={styles.ctaSection} style={{ '--stagger': '0ms' }} data-reveal>
            <h2>Start Your Child’s Journey</h2>
            <p>
              Have questions about class placement, requirements, or enrollment steps? Our admissions team is ready to help.
            </p>
            <Link to="/academy/admissions" className={styles.ctaLink}>
              <span>Admissions Info</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.ctaSection} style={{ '--stagger': '110ms' }} data-reveal>
            <h2>Curriculum &amp; Learning</h2>
            <p>
              Review how we structure classroom learning, co-curricular growth, and foundational skills across levels.
            </p>
            <Link to="/academy/academics" className={styles.ctaLink}>
              <span>View Academics</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <AcademyFooter />
    </div>
  );
};

export default Academy;