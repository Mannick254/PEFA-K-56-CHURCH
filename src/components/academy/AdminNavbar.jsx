import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import styles from '../../styles/academy/ANavbar.module.css';
import {
  FaUserPlus, FaHome, FaBook, FaUsers, FaUserGraduate,
  FaSignOutAlt, FaChevronDown, FaShieldAlt, FaExternalLinkAlt, FaUserCircle
} from 'react-icons/fa';
import useAuthStore from '../../store';

const isAcademySubdomain = () => {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.includes('academy');
};

const NavGroup = ({
  group,
  isOpen,
  isActiveGroup,
  isMobile,
  onToggle,
  onOpen,
  onClose,
}) => {
  const basePath = isAcademySubdomain() ? '/' : '/academy/admin/';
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
              to={basePath + link.to}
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

const AcademyAdminNavbar = () => {
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [isMenuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openGroupIndex, setOpenGroupIndex] = useState(null);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 1024
  );
  const [isProfileMenuOpen, setProfileMenuOpen] = useState(false);

  const headerRef = useRef(null);
  const profileMenuRef = useRef(null);

  const isSubdomain = useMemo(() => isAcademySubdomain(), []);
  const basePath = isSubdomain ? '/' : '/academy/admin/';

  const closeAll = useCallback(() => {
    setMenuOpen(false);
    setOpenGroupIndex(null);
    setProfileMenuOpen(false);
  }, []);

  const syncHeaderHeight = useCallback(() => {
    if (headerRef.current) {
      document.documentElement.style.setProperty(
        '--navbar-height',
        `${headerRef.current.offsetHeight}px`
      );
    }
  }, []);

  useEffect(() => {
    syncHeaderHeight();
    const handleScroll = () => setScrolled(window.scrollY > 5);
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 1024);
      syncHeaderHeight();
    };
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [syncHeaderHeight]);

  const handleLogout = async () => {
    await signOut();
    closeAll();
    navigate(isSubdomain ? '/login' : '/academy/login');
  };

  const navGroups = useMemo(
    () => [
      {
        title: 'Admissions',
        icon: <FaUserPlus />,
        links: [
          { to: 'admissions', label: 'New Admissions', desc: 'Review and process applications', icon: <FaUserPlus /> },
        ],
      },
      {
        title: 'Academics',
        icon: <FaBook />,
        links: [
          { to: 'courses', label: 'Courses', desc: 'Manage subjects and curriculum', icon: <FaBook /> },
          { to: 'teachers', label: 'Teachers', desc: 'View and manage teaching staff', icon: <FaUserGraduate /> },
          { to: 'register-teacher', label: 'Register Teacher', desc: 'Add a new teacher', icon: <FaUserPlus /> },
        ],
      },
      {
        title: 'Students',
        icon: <FaUsers />,
        links: [
          { to: 'students', label: 'All Students', desc: 'Browse student directory', icon: <FaUsers /> },
          { to: 'register-student', label: 'Register Student', desc: 'Add a new student', icon: <FaUserPlus /> },
        ],
      },
    ],
    []
  );

  const toggleProfileMenu = () => setProfileMenuOpen((prev) => !prev);

  const brandLink = isSubdomain ? '/' : '/academy/admin';
  const dashboardLink = isSubdomain ? '/' : '/academy/admin';
  const profileLink = isSubdomain ? '/profile' : '/academy/admin/profile';
  const settingsLink = isSubdomain ? '/settings' : '/academy/admin/settings';

  return (
    <header ref={headerRef} className={`${styles.navbar} ${scrolled ? styles.scrolled : ''}`}>
      <div className={styles.utilityBar}>
        <div className={styles.utilityInner}>
          <div className={styles.utilityLeft}>
            <FaShieldAlt className={styles.shieldIcon} />
            <span>PEFA Academy • Admin Portal</span>
          </div>
          <div className={styles.utilityRight}>
            <a href={isSubdomain ? 'https://pefak56church.top' : '/'} className={styles.publicSiteLink} target={isSubdomain ? '_blank' : '_self'} rel="noopener noreferrer">
              <span>View Public Site</span>
              <FaExternalLinkAlt />
            </a>
          </div>
        </div>
      </div>

      <div className={styles.navContainer}>
        <NavLink to={brandLink} className={styles.navbarBrand} onClick={closeAll}>
            <div className={styles.logoWrapper}>
                <img src="https://res.cloudinary.com/dtcb3ffnv/image/upload/v1780723691/Untitled-design-24-_lfef05.png" alt="PEFA Academy Logo" className={styles.logo} />
            </div>
            <div className={styles.brandText}>
                <span className={styles.brandMain}>PEFA Academy</span>
                <span className={styles.brandSub}>ADMINISTRATION</span>
            </div>
        </NavLink>

        <nav className={`${styles.navMenu} ${isMenuOpen ? styles.menuOpen : ''}`} aria-label="Academy admin navigation">
            <div className={styles.navLinks}>
                <NavLink to={dashboardLink} className={({ isActive }) => `${styles.singleLink} ${isActive && (pathname === basePath || pathname === `${basePath}/`) ? styles.active : ''}`} onClick={closeAll} end>
                    <span className={styles.linkIconWrap}><FaHome /></span>
                    <span className={styles.linkLabel}>Dashboard</span>
                </NavLink>
                {navGroups.map((group, idx) => {
                    const isActiveGroup = group.links.some(link => pathname.includes(link.to));
                    return (
                        <NavGroup
                            key={group.title}
                            group={group}
                            isOpen={openGroupIndex === idx}
                            isActiveGroup={isActiveGroup}
                            isMobile={isMobile}
                            onToggle={() => setOpenGroupIndex(openGroupIndex === idx ? null : idx)}
                            onOpen={() => !isMobile && setOpenGroupIndex(idx)}
                            onClose={() => !isMobile && setOpenGroupIndex(null)}
                        />
                    );
                })}
            </div>
        </nav>

        <div className={styles.navActions}>
            <div ref={profileMenuRef} className={styles.profileMenu}>
                <button onClick={toggleProfileMenu} className={styles.profileToggle}>
                    {user ? (
                        <>
                            <img src={user.user_metadata.avatar_url || `https://i.pravatar.cc/150?u=${user.id}`} alt="User Avatar" className={styles.avatar} />
                            <span className={styles.username}>{user.user_metadata.full_name || user.email}</span>
                        </>
                    ) : <FaUserCircle size={24} />}
                    <FaChevronDown className={`${styles.profileChevron} ${isProfileMenuOpen ? styles.open : ''}`} />
                </button>
                {isProfileMenuOpen && (
                    <div className={styles.profileDropdown}>
                        <div className={styles.profileInfo}>
                            <p className={styles.profileName}>{user.user_metadata.full_name}</p>
                            <p className={styles.profileEmail}>{user.email}</p>
                        </div>
                        <NavLink to={profileLink} className={styles.profileLink} onClick={closeAll}>Profile</NavLink>
                        <NavLink to={settingsLink} className={styles.profileLink} onClick={closeAll}>Settings</NavLink>
                        <button onClick={handleLogout} className={`${styles.profileLink} ${styles.logoutButton}`}>
                            <FaSignOutAlt />
                            <span>Sign Out</span>
                        </button>
                    </div>
                )}
            </div>
        </div>

        <button
          type="button"
          className={`${styles.menuToggle} ${isMenuOpen ? styles.toggleActive : ''}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle Menu"
        >
          <span className={styles.bar}></span>
          <span className={styles.bar}></span>
          <span className={styles.bar}></span>
        </button>
      </div>
    </header>
  );
};

export default AcademyAdminNavbar;
