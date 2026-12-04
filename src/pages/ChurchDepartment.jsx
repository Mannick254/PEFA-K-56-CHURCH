import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { Sparkles, ArrowDown, SlidersHorizontal, Search, X, ArrowRight, AlertCircle, ChevronRight, Star } from '../icons';
import styles from '../styles/ChurchDepartment.module.css';
import { STATIC_MINISTRIES } from '../data/ministries';
import Seo from '../components/Seo';

const toSlug = (name) => {
  if (!name) return '';
  return name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
};

const IconRenderer = ({ iconName, size = 20 }) => {
  const IconComponent = Icons[iconName] || Icons.Sparkles;
  return <IconComponent size={size} />;
};

const useDepartments = () => {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const { data: supabaseData, error: dbError } = await supabase
          .from('church_departments')
          .select('*')
          .order('name', { ascending: true });

        if (dbError) throw dbError;

        const merged = STATIC_MINISTRIES.map(staticDept => {
          const remote = supabaseData?.find(
            r => r.name?.toLowerCase() === staticDept.name?.toLowerCase()
          );
          return {
            ...staticDept,
            ...remote,
            id: staticDept.id,
            image: remote?.image_url || staticDept.image,
            iconName: remote?.icon_name || staticDept.iconName || 'Sparkles',
            description: remote?.description || staticDept.description || '',
            category: remote?.category || staticDept.category || 'Ministry'
          };
        });

        setData(merged);
      } catch (err) {
        console.error("Fetch error:", err);
        setData(STATIC_MINISTRIES);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDepartments();
  }, []);

  return { data, isLoading };
};

const SkeletonCard = () => (
  <div className={styles.skeletonCard}>
    <div className={styles.skeletonImage} />
    <div className={styles.skeletonContent}>
      <div className={styles.skeletonBadge} />
      <div className={styles.skeletonTitle} />
      <div className={styles.skeletonText} />
      <div className={styles.skeletonText} />
    </div>
  </div>
);

const ChurchDepartment = () => {
  const { data: departments, isLoading } = useDepartments();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isToolbarExpanded, setIsToolbarExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(departments.map(d => d.category || 'Ministry'));
    return ['All', ...Array.from(cats)];
  }, [departments]);

  const filteredDepartments = useMemo(() => {
    return departments.filter(dept => {
      const matchesSearch = dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            dept.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || dept.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [departments, searchQuery, selectedCategory]);

  const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.98 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: i * 0.05,
        duration: 0.4,
        ease: [0.16, 1, 0.3, 1]
      }
    }),
    exit: { opacity: 0, y: -10, scale: 0.95, transition: { duration: 0.2 } }
  };

  const getCardLayout = (index) => {
    const pattern = [
      styles.cardLayoutDefault, // 1
      styles.cardLayoutSpan,    // 2 (Spans 2 columns)
      styles.cardLayoutDefault, // 3
      styles.cardLayoutDefault, // 4
      styles.cardLayoutDefault, // 5
      styles.cardLayoutRow,     // 6 (Full-width row)
      styles.cardLayoutSpan,    // 7 (Spans 2 columns)
      styles.cardLayoutDefault, // 8
    ];
    return pattern[index % pattern.length] || styles.cardLayoutDefault;
  };

  const leadDepartment = useMemo(() => {
    if (isLoading || searchQuery || selectedCategory !== 'All' || filteredDepartments.length === 0) {
        return null;
    }
    return filteredDepartments[0];
  }, [isLoading, searchQuery, selectedCategory, filteredDepartments]);

  const featuredDepartments = useMemo(() => {
      const leadId = leadDepartment ? leadDepartment.id : null;
      const candidates = departments.filter(d => d.id !== leadId && d.image);
      return [...candidates].sort(() => 0.5 - Math.random()).slice(0, 4);
  }, [departments, leadDepartment]);

  const departmentsForGrid = useMemo(() => {
    const excludedIds = new Set(featuredDepartments.map(d => d.id));

    if (!isMobile && leadDepartment) {
        excludedIds.add(leadDepartment.id);
    }

    return filteredDepartments.filter(d => !excludedIds.has(d.id));
  }, [filteredDepartments, leadDepartment, featuredDepartments, isMobile]);

  return (
    <>
      <Seo 
        title="Church Departments & Ministries" 
        description="Explore the active departments and serving opportunities at PEFA Kawangware 56." 
      />
      
      <section className={styles.wrapper}>
        <div className={styles.container}>
          <header className={styles.header}>
            <div className={styles.headerHeadlineGroup}>
              <span className={styles.kicker}>PEFA KAWANGWARE 56</span>
              <h1 className={styles.title}>Church Ministries & Departments</h1>
              <p className={styles.headerDescription}>
                A complete dispatch of active departments, operational units, and community serving opportunities across our church.
              </p>
            </div>

            <div className={styles.mobileActions}>
                <a href="#directory-grid" className={styles.cnnMobileBtn}>
                    <ArrowDown size={16} /> View Directory
                </a>
                <button className={styles.mobileFilterBtn} onClick={() => setIsToolbarExpanded(!isToolbarExpanded)}>
                    <SlidersHorizontal size={16} /> Filter & Search
                </button>
            </div>

            <div className={`${styles.filterToolbar} ${isToolbarExpanded ? styles.toolbarExpanded : ''}`}>
              <div className={styles.searchBox}>
                <Search size={16} className={styles.searchIcon} />
                <input 
                  type="text" 
                  placeholder="Search departments..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={styles.searchInput}
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className={styles.clearBtn}>
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className={styles.categoryPills}>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`${styles.pill} ${selectedCategory === cat ? styles.activePill : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </header>

          <div className={styles.contentGrid}>
            <main id="directory-grid">
              {leadDepartment && !isMobile && (
                <motion.div 
                  className={styles.leadFeatureCard}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <Link to={`/church-department-reader/${toSlug(leadDepartment.name)}`} className={styles.leadLink}>
                    <div className={styles.leadImageWrapper}>
                      <img src={leadDepartment.image} alt={leadDepartment.name} className={styles.leadImage} />
                      <span className={styles.leadBadge}>FEATURED MINISTRY</span>
                    </div>
                    <div className={styles.leadContent}>
                      <div className={styles.leadHeader}>
                        <IconRenderer iconName={leadDepartment.iconName} size={22} />
                        <span className={styles.leadCategory}>{leadDepartment.category || 'Ministry'}</span>
                      </div>
                      <h2 className={styles.leadTitle}>{leadDepartment.name}</h2>
                      <p className={styles.leadDescription}>
                        {leadDepartment.description}
                      </p>
                      <span className={styles.leadAction}>
                        Read Full Dispatch <ArrowRight size={16} />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              )}

              <div className={styles.departmentGrid}>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
                ) : departmentsForGrid.length === 0 ? (
                  <div className={styles.noResults}>
                    <AlertCircle size={32} />
                    <h3>No departments match your filter</h3>
                    <p>Try clearing your search terms or choosing another category.</p>
                    <button onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }} className={styles.resetBtn}>
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {departmentsForGrid.map((dept, index) => {
                      const cardLayoutClass = getCardLayout(index);

                      return (
                        <motion.div
                          key={dept.id}
                          custom={index}
                          variants={cardVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          layout
                          className={cardLayoutClass}
                        >
                          <Link to={`/church-department-reader/${toSlug(dept.name)}`} className={styles.card}>
                            <div className={styles.imageWrapper}>
                              <img src={dept.image} alt={dept.name} className={styles.cardImage} loading="lazy" />
                              <div className={styles.iconBadge}>
                                <IconRenderer iconName={dept.iconName} size={18} />
                              </div>
                            </div>

                            <div className={styles.cardContent}>
                              <span className={styles.cardTag}>{dept.category || 'Ministry'}</span>
                              <h3 className={styles.cardTitle}>{dept.name}</h3>
                              <p className={styles.cardDescription}>
                                {dept.description}
                              </p>
                              <span className={styles.cardAction}>
                                Learn More <ChevronRight size={15} />
                              </span>
                            </div>
                          </Link>
                        </motion.div>
                      )}
                    )}
                  </AnimatePresence>
                )}
              </div>
            </main>
            
            <aside className={styles.sidebar}>
              <div className={styles.sidebarHeader}>
                <Star size={20} className={styles.sidebarIcon} />
                <h3>Featured Ministries</h3>
              </div>
              <div className={styles.sideCardsContainer}>
                {featuredDepartments.map(dept => (
                  <Link to={`/church-department-reader/${toSlug(dept.name)}`} key={dept.id} className={styles.sideCard}>
                    <div className={styles.sideCardImageWrapper}>
                      <img src={dept.image} alt={dept.name} className={styles.sideCardImage} />
                    </div>
                    <div className={styles.sideCardContent}>
                      <span className={styles.sideCardTag}>{dept.category}</span>
                      <h4 className={styles.sideCardTitle}>{dept.name}</h4>
                    </div>
                  </Link>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
};

export default ChurchDepartment;