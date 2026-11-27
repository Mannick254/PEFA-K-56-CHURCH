import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import styles from '../../styles/AdminNavbar.module.css';
import {
  FaUsers, FaUserGraduate, FaChild, FaCalendarCheck, FaUserPlus, FaHome, FaBook,
  FaCalendarAlt, FaPray, FaFileAlt, FaHandHoldingHeart, FaInfoCircle, FaLandmark,
  FaBible, FaChurch, FaSignOutAlt, FaChevronDown, FaDatabase,
  FaImage, FaVideo, FaSearch, FaExternalLinkAlt, FaShieldAlt, FaTimes
} from 'react-icons/fa';
import useAuthStore from '../../store';

const NavGroup = ({
  group,
  isOpen,
  isActiveGroup,
  isMobile,
  onToggle,
  onOpen,
  onClose,
}) => {
  return (
    <div
      className={`${styles.navGroup} ${isOpen ? styles.groupOpen : ''} ${
        isActiveGroup ? styles.groupActive : ''
      }`}
      onMouseEnter={!isMobile ? onOpen : undefined}
      onMouseLeave={!isMobile ? onClose : undefined}
    >
      <button
        type="button"
        className={styles.groupToggle}
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className={styles.groupIcon}>{group.icon}</span>
        <span className={styles.groupTitle}>{group.title}</span>
        <FaChevronDown className={styles.chevron} />
      </button>

      <div className={styles.dropdown} role="menu">
        <div className={styles.dropdownHeader}>
          <span className={styles.dropdownHeading}>{group.title}</span>
          <span className={styles.dropdownCount}>{group.links.length} modules</span>
        </div>
        <div className={styles.dropdownGrid}>
          {group.links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              role="menuitem"
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.active : ''}`
              }
              onClick={onClose}
            >
              <span className={styles.linkIconWrap}>{link.icon}</span>
              <span className={styles.linkTextWrap}>
                <span className={styles.linkLabel}>{link.label}</span>
                {link.desc && <span className={styles.linkDesc}>{link.desc}</span>}
              </span>
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
};

const AdminNavbar = () => {
  const { signOut } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [isMenuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openGroupIndex, setOpenGroupIndex] = useState(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 1024 : false
  );
  const [quickQuery, setQuickQuery] = useState('');

  const headerRef = useRef(null);
  const toggleBtnRef = useRef(null);

  const closeAll = useCallback(() => {
    setMenuOpen(false);
    setOpenGroupIndex(null);
    setQuickQuery('');
  }, []);

  const syncHeaderHeight = useCallback(() => {
    if (headerRef.current) {
      headerRef.current.style.setProperty(
        '--navbar-height',
        `${headerRef.current.offsetHeight}px`
      );
    }
  }, []);

  useEffect(() => {
    syncHeaderHeight();
    const handleScroll = () => setScrolled(window.scrollY > 12);
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      if (!mobile) setMenuOpen(false);
      syncHeaderHeight();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [syncHeaderHeight]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(event.target)
      ) {
        closeAll();
      }
    };

    const handleEsc = (event) => {
      if (event.key === 'Escape') closeAll();
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [closeAll]);

  const handleLogout = async () => {
    await signOut();
    closeAll();
    navigate('/');
  };

  const navGroups = useMemo(
    () => [
      {
        title: 'Live & Media',
        icon: <FaVideo />,
        links: [
          {
            to: '/admin/live',
            label: 'Live Stream',
            desc: 'Broadcast controls & stream status',
            icon: <FaVideo />,
          },
          {
            to: '/admin/k56-gallery',
            label: 'K56 Gallery',
            desc: 'Event photos & media uploads',
            icon: <FaImage />,
          },
        ],
      },
      {
        title: 'Registry & Data',
        icon: <FaDatabase />,
        links: [
          {
            to: '/admin/view-data',
            label: 'All Records',
            desc: 'Master registry & database overview',
            icon: <FaDatabase />,
          },
          {
            to: '/admin/members',
            label: 'Members',
            desc: 'Congregation directory & profiles',
            icon: <FaUsers />,
          },
          {
            to: '/admin/youth',
            label: 'Youth',
            desc: 'Youth ministry roster',
            icon: <FaUserGraduate />,
          },
          {
            to: '/admin/children',
            label: 'Children',
            desc: 'Sunday school & kids registry',
            icon: <FaChild />,
          },
          {
            to: '/admin/attendance',
            label: 'Attendance',
            desc: 'Service headcount & logs',
            icon: <FaCalendarCheck />,
          },
          {
            to: '/admin/visitors',
            label: 'Visitors',
            desc: 'First-time guest follow-ups',
            icon: <FaUserPlus />,
          },
          {
            to: '/admin/connect',
            label: 'Connect Requests',
            desc: 'Inquiries & pastoral outreach',
            icon: <FaUserPlus />,
          },
        ],
      },
      {
        title: 'Publishing',
        icon: <FaHome />,
        links: [
          {
            to: '/admin/home-page',
            label: 'Home Page',
            desc: 'Main landing sections',
            icon: <FaHome />,
          },
          {
            to: '/admin/hero-admin',
            label: 'Hero Banner',
            desc: 'Theme of the year & CTA',
            icon: <FaHome />,
          },
          {
            to: '/admin/sermons',
            label: 'Sermons',
            desc: 'Messages, notes & video links',
            icon: <FaBook />,
          },
          {
            to: '/admin/blog',
            label: 'Blog & Articles',
            desc: 'Editorial posts & updates',
            icon: <FaBook />,
          },
          {
            to: '/admin/events',
            label: 'Events',
            desc: 'Upcoming church calendar',
            icon: <FaCalendarAlt />,
          },
          {
            to: '/admin/prayers',
            label: 'Prayer Wall',
            desc: 'Prayer requests & highlights',
            icon: <FaPray />,
          },
          {
            to: '/admin/kindness-acts',
            label: 'Kindness Acts',
            desc: 'Community outreach stories',
            icon: <FaHandHoldingHeart />,
          },
        ],
      },
      {
        title: 'Church & Doctrine',
        icon: <FaChurch />,
        links: [
          {
            to: '/admin/about-page',
            label: 'About Us',
            desc: 'Mission, vision & leadership',
            icon: <FaInfoCircle />,
          },
          {
            to: '/admin/statement-of-faith',
            label: 'Statement of Faith',
            desc: 'Core beliefs & tenets',
            icon: <FaFileAlt />,
          },
          {
            to: '/admin/jesus-lessons',
            label: 'Jesus Lessons',
            desc: 'Scripture insights & studies',
            icon: <FaBible />,
          },
          {
            to: '/admin/church-established',
            label: 'Foundation',
            desc: 'Church history & milestones',
            icon: <FaChurch />,
          },
          {
            to: '/admin/church-importance',
            label: 'Landmarks',
            desc: 'Heritage & community impact',
            icon: <FaLandmark />,
          },
          {
            to: '/admin/church-department',
            label: 'Departments',
            desc: 'Ministries & service teams',
            icon: <FaChurch />,
          },
        ],
      },
    ],
    []
  );

  const flatLinks = useMemo(
    () =>
      navGroups.flatMap((group) =>
        group.links.map((link) => ({ ...link, groupTitle: group.title }))
      ),
    [navGroups]
  );

  const searchResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return flatLinks.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.groupTitle.toLowerCase().includes(q) ||
        (item.desc && item.desc.toLowerCase().includes(q))
    );
  }, [flatLinks, quickQuery]);

  const toggleGroup = (index) => {
    setOpenGroupIndex((prev) => (prev === index ? null : index));
  };

  return (
    <header
      ref={headerRef}
      className={`${styles.navbar} ${scrolled ? styles.scrolled : ''}`}
    >
      <div className={styles.utilityBar}>
        <div className={styles.utilityInner}>
          <div className={styles.utilityLeft}>
            <FaShieldAlt className={styles.shieldIcon} />
            <span>PEFA KAWANGWARE 56 • OFFICIAL ADMIN PORTAL</span>
          </div>
          <div className={styles.utilityRight}>
            <Link to="/" className={styles.publicSiteLink} onClick={closeAll}>
              <span>View Public Site</span>
              <FaExternalLinkAlt />
            </Link>
          </div>
        </div>
      </div>

      <div className={styles.navContainer}>
        <NavLink to="/admin" className={styles.navbarBrand} onClick={closeAll}>
          <div className={styles.logoWrapper}>
            <img
              src="https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png"
              alt=""
              className={styles.logo}
            />
          </div>
          <div className={styles.brandText}>
            <span className={styles.brandMain}>PEFA FiftySix</span>
            <span className={styles.brandSub}>ADMINISTRATION PORTAL</span>
          </div>
        </NavLink>

        <div className={styles.quickSearchBox}>
          <FaSearch className={styles.searchIcon} />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Jump to module..."
            aria-label="Jump to admin module"
            className={styles.quickSearchInput}
          />
          {quickQuery && (
            <button
              type="button"
              onClick={() => setQuickQuery('')}
              className={styles.clearSearchBtn}
              aria-label="Clear search"
            >
              <FaTimes />
            </button>
          )}

          {quickQuery.trim() !== '' && (
            <div className={styles.searchDropdown}>
              {searchResults.length === 0 ? (
                <div className={styles.searchEmpty}>No matching admin module</div>
              ) : (
                searchResults.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={styles.searchResultItem}
                    onClick={closeAll}
                  >
                    <span className={styles.linkIconWrap}>{item.icon}</span>
                    <span className={styles.linkTextWrap}>
                      <span className={styles.linkLabel}>{item.label}</span>
                      <span className={styles.linkDesc}>{item.groupTitle}</span>
                    </span>
                  </NavLink>
                ))
              )}
            </div>
          )}
        </div>

        <nav
          className={`${styles.navMenu} ${isMenuOpen ? styles.menuOpen : ''}`}
          aria-label="Admin navigation"
        >
          <div className={styles.navLinks}>
            {navGroups.map((group, idx) => {
              const isActiveGroup = group.links.some(
                (link) => pathname === link.to || pathname.startsWith(`${link.to}/`)
              );
              return (
                <NavGroup
                  key={group.title}
                  group={group}
                  isOpen={openGroupIndex === idx}
                  isActiveGroup={isActiveGroup}
                  isMobile={isMobile}
                  onToggle={() => toggleGroup(idx)}
                  onOpen={() => setOpenGroupIndex(idx)}
                  onClose={() => setOpenGroupIndex(null)}
                />
              );
            })}

            <div className={styles.navActions}>
              <button
                type="button"
                onClick={handleLogout}
                className={styles.logoutButton}
              >
                <FaSignOutAlt />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </nav>

        <button
          ref={toggleBtnRef}
          type="button"
          className={`${styles.menuToggle} ${isMenuOpen ? styles.toggleActive : ''}`}
          onClick={() => {
            syncHeaderHeight();
            setMenuOpen((prev) => !prev);
          }}
          aria-label="Toggle Menu"
          aria-expanded={isMenuOpen}
        >
          <span className={styles.bar} />
          <span className={styles.bar} />
          <span className={styles.bar} />
        </button>
      </div>
    </header>
  );
};

export default AdminNavbar;