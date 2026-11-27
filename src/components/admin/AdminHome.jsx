import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import styles from '../../styles/AdminHome.module.css';
import { supabase } from '../../supabaseClient';
import WarningModal from './WarningModal';
import CreateAdmin from './CreateAdmin';
import AdminList from './AdminList';
import {
  FaUsers, FaUserGraduate, FaChild, FaCalendarCheck, FaUserPlus, FaHome, FaBook,
  FaCalendarAlt, FaPray, FaFileAlt, FaHandHoldingHeart, FaInfoCircle, FaLandmark,
  FaBible, FaChurch, FaDatabase, FaImage, FaVideo, FaUserShield, FaSearch,
  FaChevronRight, FaChevronDown, FaTimes, FaLayerGroup, FaShieldAlt
} from 'react-icons/fa';

const SERVICE_GROUPS = [
  {
    id: 'live',
    title: 'Live & Media',
    icon: <FaVideo />,
    description: 'Broadcast stream controls & photo galleries',
    links: [
      {
        to: '/admin/live',
        label: 'Live Stream Control',
        desc: 'Manage active broadcast links & status',
        icon: <FaVideo />,
        badge: 'Live',
      },
      {
        to: '/admin/k56-gallery',
        label: 'K56 Media Gallery',
        desc: 'Upload & curate event photography',
        icon: <FaImage />,
      },
    ],
  },
  {
    id: 'data',
    title: 'Registry & Data',
    icon: <FaDatabase />,
    description: 'Congregation directories, attendance & follow-ups',
    links: [
      {
        to: '/admin/view-data',
        label: 'All Records Explorer',
        desc: 'Unified database view & exports',
        icon: <FaDatabase />,
      },
      {
        to: '/admin/members',
        label: 'Members Directory',
        desc: 'Registered church members',
        icon: <FaUsers />,
        statKey: 'members',
      },
      {
        to: '/admin/youth',
        label: 'Youth Ministry',
        desc: 'Youth fellowship roster',
        icon: <FaUserGraduate />,
      },
      {
        to: '/admin/children',
        label: 'Children Ministry',
        desc: 'Sunday school & kids records',
        icon: <FaChild />,
      },
      {
        to: '/admin/attendance',
        label: 'Attendance Logs',
        desc: 'Weekly service headcount',
        icon: <FaCalendarCheck />,
      },
      {
        to: '/admin/visitors',
        label: 'Visitor Directory',
        desc: 'First-time guest check-ins',
        icon: <FaUserPlus />,
        statKey: 'visitors',
      },
      {
        to: '/admin/connect',
        label: 'Connect Requests',
        desc: 'Pastoral inquiries & callbacks',
        icon: <FaUserPlus />,
      },
    ],
  },
  {
    id: 'publishing',
    title: 'Public Publishing',
    icon: <FaHome />,
    description: 'Homepage banners, sermons, events & prayers',
    links: [
      {
        to: '/admin/home-page',
        label: 'Home Page Config',
        desc: 'Landing sections & mission statement',
        icon: <FaHome />,
      },
      {
        to: '/admin/hero-admin',
        label: 'Hero Banners',
        desc: 'Annual theme & primary hero CTA',
        icon: <FaHome />,
      },
      {
        to: '/admin/sermons',
        label: 'Sermons Library',
        desc: 'Messages, notes & video archives',
        icon: <FaBook />,
        statKey: 'sermons',
      },
      {
        to: '/admin/blog',
        label: 'Blog & Articles',
        desc: 'Newsroom stories & announcements',
        icon: <FaBook />,
      },
      {
        to: '/admin/events',
        label: 'Church Events',
        desc: 'Upcoming calendar & schedules',
        icon: <FaCalendarAlt />,
        statKey: 'events',
      },
      {
        to: '/admin/prayers',
        label: 'Prayer Requests',
        desc: 'Congregation prayer submissions',
        icon: <FaPray />,
        statKey: 'prayers',
      },
      {
        to: '/admin/kindness-acts',
        label: 'Kindness Outreach',
        desc: 'Community support initiatives',
        icon: <FaHandHoldingHeart />,
      },
    ],
  },
  {
    id: 'content',
    title: 'Church & Doctrine',
    icon: <FaChurch />,
    description: 'Core beliefs, history, lessons & departments',
    links: [
      {
        to: '/admin/about-page',
        label: 'About Us',
        desc: 'Leadership, vision & church profile',
        icon: <FaInfoCircle />,
      },
      {
        to: '/admin/statement-of-faith',
        label: 'Statement of Faith',
        desc: 'Core doctrinal tenets',
        icon: <FaFileAlt />,
      },
      {
        to: '/admin/jesus-lessons',
        label: 'Jesus Lessons',
        desc: 'Scripture studies & parables',
        icon: <FaBible />,
      },
      {
        to: '/admin/church-established',
        label: 'Church Foundation',
        desc: 'History & founding milestones',
        icon: <FaChurch />,
      },
      {
        to: '/admin/church-importance',
        label: 'Landmarks & Impact',
        desc: 'Community footprint & heritage',
        icon: <FaLandmark />,
      },
      {
        to: '/admin/church-department',
        label: 'Departments Hub',
        desc: 'Ministries & service teams',
        icon: <FaChurch />,
      },
    ],
  },
];

const AdminHome = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [expandedGroup, setExpandedGroup] = useState('data');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [counts, setCounts] = useState({
    members: null,
    sermons: null,
    events: null,
    prayers: null,
    visitors: null,
  });

  const searchInputRef = useRef(null);

  useEffect(() => {
    const hasAcknowledged = localStorage.getItem('hasAcknowledgedAdminWarning');
    if (hasAcknowledged !== 'true') {
      setIsModalOpen(true);
    }
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Press "/" to focus search bar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch live lightweight counts from Supabase
  useEffect(() => {
    let isMounted = true;

    const fetchTableCount = async (table) => {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      return error ? null : count;
    };

    const loadStats = async () => {
      const [members, sermons, events, prayers, visitors] = await Promise.all([
        fetchTableCount('members'),
        fetchTableCount('sermons'),
        fetchTableCount('events'),
        fetchTableCount('prayers'),
        fetchTableCount('visitors'),
      ]);

      if (isMounted) {
        setCounts({ members, sermons, events, prayers, visitors });
      }
    };

    loadStats();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleCloseModal = () => {
    localStorage.setItem('hasAcknowledgedAdminWarning', 'true');
    setIsModalOpen(false);
  };

  const toggleGroupAccordion = (groupId) => {
    setExpandedGroup((prev) => (prev === groupId ? null : groupId));
  };

  const filteredGroups = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return SERVICE_GROUPS.map((group) => {
      if (activeCategory !== 'ALL' && group.id !== activeCategory) {
        return null;
      }

      if (!query) return group;

      const matchingLinks = group.links.filter(
        (link) =>
          link.label.toLowerCase().includes(query) ||
          link.desc.toLowerCase().includes(query) ||
          link.to.toLowerCase().includes(query)
      );

      if (matchingLinks.length > 0 || group.title.toLowerCase().includes(query)) {
        return {
          ...group,
          links: matchingLinks.length > 0 ? matchingLinks : group.links,
        };
      }

      return null;
    }).filter(Boolean);
  }, [searchTerm, activeCategory]);

  const totalToolsCount = useMemo(
    () => SERVICE_GROUPS.reduce((acc, g) => acc + g.links.length, 0),
    []
  );

  return (
    <div className={styles.homeContainer}>
      <WarningModal isOpen={isModalOpen} onClose={handleCloseModal} />

      {/* eCitizen-inspired Portal Banner */}
      <header className={styles.dashboardHeader}>
        <div className={styles.headerContent}>
          <div className={styles.portalBadge}>
            <FaShieldAlt />
            <span>PEFA KAWANGWARE 56 • ADMINISTRATION PORTAL</span>
          </div>
          <h1 className={styles.title}>Service & Management Directory</h1>
          <p className={styles.description}>
            Select a module below to manage congregation records, public content, and live broadcasts.
          </p>
        </div>

        <div className={styles.metricsBar}>
          <div className={styles.metricCard}>
            <span className={styles.metricValue}>
              {counts.members !== null ? counts.members : '—'}
            </span>
            <span className={styles.metricLabel}>Members</span>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricValue}>
              {counts.sermons !== null ? counts.sermons : '—'}
            </span>
            <span className={styles.metricLabel}>Sermons</span>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricValue}>
              {counts.events !== null ? counts.events : '—'}
            </span>
            <span className={styles.metricLabel}>Events</span>
          </div>
          <div className={styles.metricCard}>
            <span className={styles.metricValue}>{totalToolsCount}</span>
            <span className={styles.metricLabel}>Modules</span>
          </div>
        </div>
      </header>

      {/* Search & Category Filter Bar */}
      <div className={styles.stickySearchArea}>
        <div className={styles.searchWrapper}>
          <FaSearch className={styles.searchIcon} />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Find a service or module (press / to search)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchTerm('');
            }}
            aria-label="Find a service or module"
            className={styles.searchInput}
          />
          {searchTerm && (
            <button
              type="button"
              className={styles.clearSearchBtn}
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
            >
              <FaTimes />
            </button>
          )}
        </div>

        <div className={styles.chipFilterScroll} role="tablist" aria-label="Module categories">
          <button
            type="button"
            className={activeCategory === 'ALL' ? styles.activeChip : styles.chip}
            onClick={() => setActiveCategory('ALL')}
          >
            <FaLayerGroup /> All Services
          </button>
          {SERVICE_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={activeCategory === g.id ? styles.activeChip : styles.chip}
              onClick={() => setActiveCategory(g.id)}
            >
              {g.icon} {g.title}
            </button>
          ))}
        </div>
      </div>

      {/* Service Directory Grid */}
      <div className={styles.groupsGrid}>
        {filteredGroups.length > 0 ? (
          filteredGroups.map((group) => {
            const isExpanded =
              !isMobile ||
              expandedGroup === group.id ||
              searchTerm.trim().length > 0 ||
              activeCategory !== 'ALL';

            return (
              <section key={group.id} className={styles.groupCard}>
                <button
                  type="button"
                  className={styles.groupHeader}
                  onClick={() => toggleGroupAccordion(group.id)}
                  aria-expanded={isExpanded}
                >
                  <div className={styles.groupTitleWrapper}>
                    <span className={styles.groupIcon}>{group.icon}</span>
                    <div className={styles.groupHeadingText}>
                      <h2 className={styles.groupTitle}>{group.title}</h2>
                      <p className={styles.groupSubtext}>{group.description}</p>
                    </div>
                  </div>
                  <div className={styles.headerRight}>
                    <span className={styles.badge}>{group.links.length}</span>
                    <FaChevronDown
                      className={`${styles.accordionIcon} ${isExpanded ? styles.open : ''}`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className={styles.linksContainer}>
                    {group.links.map((link) => {
                      const statCount = link.statKey ? counts[link.statKey] : null;
                      return (
                        <Link key={link.to} to={link.to} className={styles.linkCard}>
                          <div className={styles.linkMain}>
                            <span className={styles.linkIcon}>{link.icon}</span>
                            <div className={styles.linkText}>
                              <span className={styles.linkLabel}>{link.label}</span>
                              <span className={styles.linkDesc}>{link.desc}</span>
                            </div>
                          </div>
                          <div className={styles.linkAction}>
                            {link.badge && (
                              <span className={styles.liveTag}>{link.badge}</span>
                            )}
                            {statCount !== null && statCount !== undefined && (
                              <span className={styles.countPill}>{statCount}</span>
                            )}
                            <FaChevronRight className={styles.arrowIcon} />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        ) : (
          <div className={styles.noResults}>
            <p>
              No administrative modules match "<strong>{searchTerm}</strong>"
            </p>
            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => {
                setSearchTerm('');
                setActiveCategory('ALL');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* System Access & Roles */}
      <section className={styles.adminSection}>
        <div className={styles.sectionHeader}>
          <FaUserShield className={styles.sectionIcon} />
          <div>
            <h2>System Access & Administrator Roles</h2>
            <p className={styles.sectionSubtext}>
              Provision new admin accounts and audit active dashboard permissions.
            </p>
          </div>
        </div>
        <div className={styles.adminGrid}>
          <CreateAdmin />
          <AdminList />
        </div>
      </section>
    </div>
  );
};

export default AdminHome;