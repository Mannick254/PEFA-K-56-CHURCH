import React, { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

import Home from './pages/Home';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';
import MoveToTop from './components/MoveToTop';
import ScrollToTop from './components/ScrollToTop';
import FireworksComponent from './components/Fireworks';
import InstallPWA from './components/InstallPWA';
import PrivateRoute from './components/PrivateRoute';
import Notification from './components/Notification';
import Breadcrumb from './components/Breadcrumb';
import Skeleton from './components/Skeleton';
import ChurchProject from './components/ChurchProject';
import CookieModal from './components/CookieModal';
import AcademyRoute from './components/AcademyRoute';

import useNotificationPermission from './hooks/useNotifications';
import { useScrollToHash } from './hooks/useScrollToHash';
import { DrawerProvider } from './context/DrawerContext';

import './App.css';

const ACADEMY_HOST = 'academy.pefak56church.top';

/**
 * Safely resolves lazy-loaded components:
 * 1. Uses `mod.default` when present.
 * 2. Falls back to a matching named export (`mod[exportName]`) or the first exported component.
 * 3. Logs the exact module name instead of failing silently with React error #306.
 */
const lazyImport = (factory, exportName) =>
  lazy(() =>
    factory().then((mod) => {
      if (mod?.default) {
        return { default: mod.default };
      }

      if (exportName && mod?.[exportName]) {
        return { default: mod[exportName] };
      }

      const fallbackKey = Object.keys(mod || {}).find(
        (key) => typeof mod[key] === 'function' || typeof mod[key] === 'object'
      );

      if (fallbackKey) {
        return { default: mod[fallbackKey] };
      }

      console.error(
        `[lazyImport] Component "${exportName || 'unknown'}" resolved to undefined. Check its export statement.`
      );
      return mod;
    })
  );

// Public & content pages
const About = lazyImport(() => import('./pages/About'), 'About');
const Sermons = lazyImport(() => import('./pages/Sermons'), 'Sermons');
const SermonReader = lazyImport(() => import('./pages/SermonReader'), 'SermonReader');
const JesusLessons = lazyImport(() => import('./pages/JesusLessons'), 'JesusLessons');
const LessonReader = lazyImport(() => import('./pages/LessonReader'), 'LessonReader');
const Events = lazyImport(() => import('./pages/Events'), 'Events');
const EventReader = lazyImport(() => import('./pages/EventReader'), 'EventReader');
const StatementOfFaith = lazyImport(() => import('./pages/StatementOfFaith'), 'StatementOfFaith');
const Prayers = lazyImport(() => import('./pages/Prayers'), 'Prayers');
const Contact = lazyImport(() => import('./pages/Contact'), 'Contact');
const ChurchDepartment = lazyImport(() => import('./pages/ChurchDepartment'), 'ChurchDepartment');
const ChurchDepartmentReader = lazyImport(
  () => import('./pages/ChurchDepartmentReader'),
  'ChurchDepartmentReader'
);
const ChurchImportanceReader = lazyImport(
  () => import('./pages/ChurchImportanceReader'),
  'ChurchImportanceReader'
);
const K56GalleryPage = lazyImport(() => import('./pages/K56Gallery'), 'K56Gallery');
const Privacy = lazyImport(() => import('./pages/Privacy'), 'Privacy');
const Terms = lazyImport(() => import('./pages/Terms'), 'Terms');
const Live = lazyImport(() => import('./components/Live'), 'Live');
const Blog = lazyImport(() => import('./pages/Blog'), 'Blog');
const BlogReader = lazyImport(() => import('./pages/BlogReader'), 'BlogReader');
const Give = lazyImport(() => import('./pages/Give'), 'Give');
const ChurchData = lazyImport(() => import('./pages/ChurchData'), 'ChurchData');
const DiscipleshipPage = lazyImport(
  () => import('./components/disciple/DiscipleshipPage'),
  'DiscipleshipPage'
);

// Auth & profile pages
const Auth = lazyImport(() => import('./pages/Auth'), 'Auth');
const AdminLogin = lazyImport(() => import('./pages/AdminLogin'), 'AdminLogin');
const Profile = lazyImport(() => import('./pages/Profile'), 'Profile');
const DataLogin = lazyImport(() => import('./pages/DataLogin'), 'DataLogin');
const DiscipleshipLoginPage = lazyImport(
  () => import('./components/disciple/DiscipleshipLoginPage'),
  'DiscipleshipLoginPage'
);
const NotFound = lazyImport(() => import('./pages/NotFound'), 'NotFound');

// Academy & ICT pages
const Academy = lazyImport(() => import('./pages/Academy'), 'Academy');
const AcademyAbout = lazyImport(() => import('./pages/AcademyAbout'), 'AcademyAbout');
const AcademyContact = lazyImport(() => import('./pages/academy/Contact'), 'Contact');
const AcademyAcademics = lazyImport(() => import('./pages/academy/Academics'), 'Academics');
const AcademyAdmissions = lazyImport(() => import('./pages/academy/Admissions'), 'Admissions');
const AcademyAdmin = lazyImport(() => import('./pages/academy/AcademyAdmin'), 'AcademyAdmin');
const AcademyLogin = lazyImport(() => import('./pages/academy/AcademyLogin'), 'AcademyLogin');
const TeacherDashboard = lazyImport(
  () => import('./pages/academy/TeacherDashboard'),
  'TeacherDashboard'
);
const StudentDashboard = lazyImport(
  () => import('./pages/academy/StudentDashboard'),
  'StudentDashboard'
);
const StudentProfile = lazyImport(
  () => import('./pages/academy/StudentProfile'),
  'StudentProfile'
);
const AcademyProfile = lazyImport(() => import('./pages/academy/AcademyProfile'));
const IctHome = lazyImport(() => import('./pages/ict-team/IctHome'), 'IctHome');
const IctAbout = lazyImport(() => import('./pages/ict-team/About'), 'About');
const IctContact = lazyImport(() => import('./pages/ict-team/Contact'), 'Contact');

// Studio & presenter pages
const LyricsStudioPage = lazyImport(() => import('./pages/LyricsStudioPage'), 'LyricsStudioPage');
const MainPresenter = lazyImport(
  () => import('./components/HolyricsStudio/MainPresenter'),
  'MainPresenter'
);
const StageMonitor = lazyImport(
  () => import('./components/HolyricsStudio/StageMonitor'),
  'StageMonitor'
);
const StreamOverlay = lazyImport(
  () => import('./components/HolyricsStudio/StreamOverlay'),
  'StreamOverlay'
);

// Main Admin pages
const Admin = lazyImport(() => import('./pages/Admin'), 'Admin');
const AdminHome = lazyImport(() => import('./components/admin/AdminHome'), 'AdminHome');
const ChurchMembers = lazyImport(() => import('./components/admin/ChurchMembers'), 'ChurchMembers');
const Youth = lazyImport(() => import('./components/admin/Youth'), 'Youth');
const Children = lazyImport(() => import('./components/admin/Children'), 'Children');
const SundayService = lazyImport(() => import('./components/admin/SundayService'), 'SundayService');
const Visitors = lazyImport(() => import('./components/admin/Visitors'), 'Visitors');
const AdminSermons = lazyImport(() => import('./components/admin/Sermons'), 'Sermons');
const AdminEvents = lazyImport(() => import('./components/admin/Events'), 'Events');
const AdminPrayers = lazyImport(() => import('./components/admin/Prayers'), 'Prayers');
const AdminStatementOfFaith = lazyImport(
  () => import('./components/admin/StatementOfFaith'),
  'StatementOfFaith'
);
const AboutAdmin = lazyImport(() => import('./components/admin/AboutAdmin'), 'AboutAdmin');
const ChurchEstablishedAdmin = lazyImport(
  () => import('./components/admin/ChurchEstablishedAdmin'),
  'ChurchEstablishedAdmin'
);
const ChurchImportanceAdmin = lazyImport(
  () => import('./components/admin/ChurchImportanceAdmin'),
  'ChurchImportanceAdmin'
);
const ChurchPurposeAdmin = lazyImport(
  () => import('./components/admin/ChurchPurposeAdmin'),
  'ChurchPurposeAdmin'
);
const HomeAdmin = lazyImport(() => import('./components/admin/HomeAdmin'), 'HomeAdmin');
const HeroAdmin = lazyImport(() => import('./components/admin/HeroAdmin'), 'HeroAdmin');
const JesusLessonsAdmin = lazyImport(
  () => import('./components/admin/JesusLessonsAdmin'),
  'JesusLessonsAdmin'
);
const KindnessActs = lazyImport(() => import('./components/admin/KindnessActs'), 'KindnessActs');
const DataView = lazyImport(() => import('./components/admin/DataView'), 'DataView');
const AdminChurchDepartment = lazyImport(
  () => import('./components/admin/ChurchDepartment'),
  'ChurchDepartment'
);
const K56GalleryAdmin = lazyImport(
  () => import('./components/admin/K56GalleryAdmin'),
  'K56GalleryAdmin'
);
const LiveAdmin = lazyImport(() => import('./components/admin/LiveAdmin'), 'LiveAdmin');
const AdminBlog = lazyImport(() => import('./components/admin/AdminBlog'), 'AdminBlog');
const EmailAdmin = lazyImport(() => import('./components/admin/EmailAdmin'), 'EmailAdmin');

const AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/password-reset',
  '/admin-login',
  '/data-login',
  '/discipleship/login',
]);

const FIREWORKS_DURATION_MS = 4000;

const isAcademySubdomain = () => {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.toLowerCase() === ACADEMY_HOST;
};

const AcademyRoutes = () => (
  <Routes>
    <Route path="/" element={<Academy />} />
    <Route path="/academy" element={<Navigate to="/" replace />} />

    <Route path="/about" element={<AcademyAbout />} />
    <Route path="/contact" element={<AcademyContact />} />
    <Route path="/academics" element={<AcademyAcademics />} />
    <Route path="/admissions" element={<AcademyAdmissions />} />
    <Route path="/login" element={<AcademyLogin />} />

    <Route path="/academy/about" element={<Navigate to="/about" replace />} />
    <Route path="/academy/contact" element={<Navigate to="/contact" replace />} />
    <Route path="/academy/academics" element={<Navigate to="/academics" replace />} />
    <Route path="/academy/admissions" element={<Navigate to="/admissions" replace />} />
    <Route path="/academy/login" element={<Navigate to="/login" replace />} />

    <Route
      path="/admin/*"
      element={
        <AcademyRoute allowedRoles={['admin']}>
          <AcademyAdmin />
        </AcademyRoute>
      }
    />
    <Route
      path="/admin/student/:studentId"
      element={
        <AcademyRoute allowedRoles={['admin']}>
          <StudentProfile />
        </AcademyRoute>
      }
    />
    <Route
      path="/teacher/*"
      element={
        <AcademyRoute allowedRoles={['teacher', 'admin']}>
          <TeacherDashboard />
        </AcademyRoute>
      }
    />
    <Route
      path="/student/profile"
      element={
        <AcademyRoute allowedRoles={['student', 'admin']}>
          <AcademyProfile />
        </AcademyRoute>
      }
    />
    <Route
      path="/student/*"
      element={
        <AcademyRoute allowedRoles={['student', 'admin']}>
          <StudentDashboard />
        </AcademyRoute>
      }
    />

    <Route path="*" element={<NotFound />} />
  </Routes>
);

const MainSiteRoutes = ({ setNotification }) => (
  <Routes>
    {/* Public routes */}
    <Route path="/" element={<Home setNotification={setNotification} />} />
    <Route path="/about" element={<About />} />
    <Route path="/sermons" element={<Sermons />} />
    <Route path="/sermons/:titleSlug" element={<SermonReader />} />
    <Route path="/lessons" element={<JesusLessons />} />
    <Route path="/lessons/:titleSlug" element={<LessonReader />} />
    <Route path="/events" element={<Events />} />
    <Route path="/event/:titleSlug" element={<EventReader />} />
    <Route path="/statement-of-faith" element={<StatementOfFaith />} />
    <Route path="/prayers" element={<Prayers />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/church-department" element={<ChurchDepartment />} />
    <Route
      path="/church-department-reader/:nameSlug"
      element={<ChurchDepartmentReader />}
    />
    <Route
      path="/church-importance/:titleSlug"
      element={<ChurchImportanceReader />}
    />
    <Route path="/k56-gallery" element={<K56GalleryPage />} />
    <Route path="/privacy" element={<Privacy />} />
    <Route path="/terms" element={<Terms />} />
    <Route path="/live" element={<Live />} />
    <Route path="/blog" element={<Blog />} />
    <Route path="/blog/:titleSlug" element={<BlogReader />} />
    <Route path="/give" element={<Give />} />
    <Route path="/churchproject" element={<ChurchProject />} />

    {/* Academy routes on main domain */}
    <Route path="/academy" element={<Academy />} />
    <Route path="/academy/about" element={<AcademyAbout />} />
    <Route path="/academy/contact" element={<AcademyContact />} />
    <Route path="/academy/academics" element={<AcademyAcademics />} />
    <Route path="/academy/admissions" element={<AcademyAdmissions />} />
    <Route path="/academy/login" element={<AcademyLogin />} />
    <Route
      path="/academy/admin/student/:studentId"
      element={
        <AcademyRoute allowedRoles={['admin']}>
          <StudentProfile />
        </AcademyRoute>
      }
    />
    <Route
      path="/academy/admin/*"
      element={
        <AcademyRoute allowedRoles={['admin']}>
          <AcademyAdmin />
        </AcademyRoute>
      }
    />
    <Route
      path="/academy/teacher/*"
      element={
        <AcademyRoute allowedRoles={['teacher', 'admin']}>
          <TeacherDashboard />
        </AcademyRoute>
      }
    />
    <Route
      path="/academy/student/profile"
      element={
        <AcademyRoute allowedRoles={['student', 'admin']}>
          <AcademyProfile />
        </AcademyRoute>
      }
    />
    <Route
      path="/academy/student/*"
      element={
        <AcademyRoute allowedRoles={['student', 'admin']}>
          <StudentDashboard />
        </AcademyRoute>
      }
    />

    {/* Studio & presenter routes */}
    <Route path="/lyrics-studio" element={<LyricsStudioPage />} />
    <Route path="/presenter/main" element={<MainPresenter />} />
    <Route path="/presenter/stage" element={<StageMonitor />} />
    <Route path="/presenter/stream" element={<StreamOverlay />} />

    {/* ICT Team routes */}
    <Route path="/ict-team" element={<IctHome />} />
    <Route path="/ict-team/about" element={<IctAbout />} />
    <Route path="/ict-team/contact" element={<IctContact />} />

    {/* Auth routes */}
    <Route path="/login" element={<Auth initialMode="login" />} />
    <Route path="/register" element={<Auth initialMode="register" />} />
    <Route path="/forgot-password" element={<Auth initialMode="forgotPassword" />} />
    <Route path="/password-reset" element={<Auth initialMode="resetPassword" />} />
    <Route path="/admin-login" element={<AdminLogin />} />
    <Route path="/data-login" element={<DataLogin />} />
    <Route path="/discipleship/login" element={<DiscipleshipLoginPage />} />

    {/* Protected user routes */}
    <Route
      path="/profile"
      element={
        <PrivateRoute>
          <Profile />
        </PrivateRoute>
      }
    />
    <Route
      path="/church-data"
      element={
        <PrivateRoute>
          <ChurchData />
        </PrivateRoute>
      }
    />
    <Route
      path="/discipleship"
      element={
        <PrivateRoute>
          <DiscipleshipPage />
        </PrivateRoute>
      }
    />

    {/* Main Admin routes */}
    <Route
      path="/admin"
      element={
        <PrivateRoute>
          <Admin />
        </PrivateRoute>
      }
    >
      <Route index element={<AdminHome />} />
      <Route path="members" element={<ChurchMembers />} />
      <Route path="youth" element={<Youth />} />
      <Route path="children" element={<Children />} />
      <Route path="attendance" element={<SundayService />} />
      <Route path="visitors" element={<Visitors />} />
      <Route path="sermons" element={<AdminSermons />} />
      <Route path="events" element={<AdminEvents />} />
      <Route path="prayers" element={<AdminPrayers />} />
      <Route path="statement-of-faith" element={<AdminStatementOfFaith />} />
      <Route path="about-page" element={<AboutAdmin />} />
      <Route path="church-established" element={<ChurchEstablishedAdmin />} />
      <Route path="church-importance" element={<ChurchImportanceAdmin />} />
      <Route path="church-purpose" element={<ChurchPurposeAdmin />} />
      <Route path="home-page" element={<HomeAdmin />} />
      <Route path="hero-admin" element={<HeroAdmin />} />
      <Route path="jesus-lessons" element={<JesusLessonsAdmin />} />
      <Route path="kindness-acts" element={<KindnessActs />} />
      <Route path="view-data" element={<DataView />} />
      <Route path="church-department" element={<AdminChurchDepartment />} />
      <Route path="k56-gallery" element={<K56GalleryAdmin />} />
      <Route path="live" element={<LiveAdmin />} />
      <Route path="blog" element={<AdminBlog />} />
      <Route path="email" element={<EmailAdmin />} />
    </Route>

    {/* Catch-all */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const AppContent = () => {
  const { pathname } = useLocation();
  const isAcademyHost = useMemo(() => isAcademySubdomain(), []);

  useScrollToHash();
  useNotificationPermission();

  const [showFireworks, setShowFireworks] = useState(false);
  const [notification, setNotification] = useState({ message: '', type: '' });

  useEffect(() => {
    let timer;
    try {
      const hasSeenFireworks = sessionStorage.getItem('hasSeenFireworks');
      if (!hasSeenFireworks) {
        sessionStorage.setItem('hasSeenFireworks', 'true');
        setShowFireworks(true);
        timer = setTimeout(() => {
          setShowFireworks(false);
        }, FIREWORKS_DURATION_MS);
      }
    } catch {
      // Ignore storage restrictions in sandboxed/private contexts
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleCloseNotification = () => {
    setNotification({ message: '', type: '' });
  };

  const layoutFlags = useMemo(() => {
    const isAuthPage = AUTH_PATHS.has(pathname);
    const isAdminPage = pathname.startsWith('/admin');
    const isIctPage = pathname.startsWith('/ict-team');
    const isAcademyRoute = isAcademyHost || pathname.startsWith('/academy');
    const isPresentationPage = pathname.startsWith('/presenter');
    const isLyricsStudioPage = pathname.startsWith('/lyrics-studio');

    const isStandaloneUtility = isPresentationPage || isLyricsStudioPage;
    const showChurchShell =
      !isAcademyRoute &&
      !isAuthPage &&
      !isAdminPage &&
      !isIctPage &&
      !isStandaloneUtility;

    return {
      isAdminPage: isAdminPage || (isAcademyHost && pathname.startsWith('/admin')),
      showChurchNavbar: showChurchShell,
      showChurchFooter: showChurchShell,
      hasNavbarOffset: showChurchShell,
      showBreadcrumb: showChurchShell && pathname !== '/',
      showCookieModal: !isStandaloneUtility,
      showFloatingWidgets: !isStandaloneUtility,
    };
  }, [pathname, isAcademyHost]);

  return (
    <div className={`app-container ${layoutFlags.isAdminPage ? 'admin-layout' : ''}`}>
      {layoutFlags.showCookieModal && <CookieModal />}
      <Notification
        message={notification.message}
        type={notification.type}
        onClose={handleCloseNotification}
      />
      {showFireworks && <FireworksComponent options={{ fullscreen: true }} />}
      {layoutFlags.showChurchNavbar && <Navbar />}
      {layoutFlags.showBreadcrumb && (
        <div className="breadcrumb-container">
          <Breadcrumb />
        </div>
      )}

      <main className={layoutFlags.hasNavbarOffset ? 'content-with-navbar' : ''}>
        <ErrorBoundary>
          <Suspense fallback={<Skeleton />}>
            {isAcademyHost ? (
              <AcademyRoutes />
            ) : (
              <MainSiteRoutes setNotification={setNotification} />
            )}
          </Suspense>
        </ErrorBoundary>
      </main>

      {layoutFlags.showChurchFooter && <Footer />}
      {layoutFlags.showFloatingWidgets && <MoveToTop />}
      {layoutFlags.showFloatingWidgets && <InstallPWA />}
    </div>
  );
};

function App() {
  return (
    <HelmetProvider>
      <Router future={{ v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <DrawerProvider>
          <AppContent />
        </DrawerProvider>
      </Router>
    </HelmetProvider>
  );
}

export default App;
