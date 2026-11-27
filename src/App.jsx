import React, { Suspense, lazy, useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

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

// Public & content pages
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Sermons = lazy(() => import('./pages/Sermons'));
const SermonReader = lazy(() => import('./pages/SermonReader'));
const JesusLessons = lazy(() => import('./pages/JesusLessons'));
const LessonReader = lazy(() => import('./pages/LessonReader'));
const Events = lazy(() => import('./pages/Events'));
const EventReader = lazy(() => import('./pages/EventReader'));
const StatementOfFaith = lazy(() => import('./pages/StatementOfFaith'));
const Prayers = lazy(() => import('./pages/Prayers'));
const Contact = lazy(() => import('./pages/Contact'));
const ChurchDepartment = lazy(() => import('./pages/ChurchDepartment'));
const ChurchDepartmentReader = lazy(() => import('./pages/ChurchDepartmentReader'));
const ChurchImportanceReader = lazy(() => import('./pages/ChurchImportanceReader'));
const K56GalleryPage = lazy(() => import('./pages/K56Gallery'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const Live = lazy(() => import('./components/Live'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogReader = lazy(() => import('./pages/BlogReader'));
const Give = lazy(() => import('./pages/Give'));
const ChurchData = lazy(() => import('./pages/ChurchData'));
const DiscipleshipPage = lazy(() => import('./components/disciple/DiscipleshipPage'));

// Auth & profile pages
const Auth = lazy(() => import('./pages/Auth'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const Profile = lazy(() => import('./pages/Profile'));
const DataLogin = lazy(() => import('./pages/DataLogin'));
const DiscipleshipLoginPage = lazy(() => import('./components/disciple/DiscipleshipLoginPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Academy & ICT pages
const Academy = lazy(() => import('./pages/Academy'));
const AcademyAbout = lazy(() => import('./pages/AcademyAbout'));
const AcademyContact = lazy(() => import('./pages/academy/Contact'));
const AcademyAcademics = lazy(() => import('./pages/academy/Academics'));
const AcademyAdmissions = lazy(() => import('./pages/academy/Admissions'));
const AcademyAdmin = lazy(() => import('./pages/academy/AcademyAdmin'));
const AcademyLogin = lazy(() => import('./pages/academy/AcademyLogin'));
const TeacherDashboard = lazy(() => import('./pages/academy/TeacherDashboard'));
const StudentDashboard = lazy(() => import('./pages/academy/StudentDashboard'));
const IctHome = lazy(() => import('./pages/ict-team/IctHome'));
const IctAbout = lazy(() => import('./pages/ict-team/About'));
const IctContact = lazy(() => import('./pages/ict-team/Contact'));

// Studio & presenter pages
const LyricsStudioPage = lazy(() => import('./pages/LyricsStudioPage'));
const MainPresenter = lazy(() => import('./components/HolyricsStudio/MainPresenter'));
const StageMonitor = lazy(() => import('./components/HolyricsStudio/StageMonitor'));
const StreamOverlay = lazy(() => import('./components/HolyricsStudio/StreamOverlay'));

// Main Admin pages
const Admin = lazy(() => import('./pages/Admin'));
const AdminHome = lazy(() => import('./components/admin/AdminHome'));
const ChurchMembers = lazy(() => import('./components/admin/ChurchMembers'));
const Youth = lazy(() => import('./components/admin/Youth'));
const Children = lazy(() => import('./components/admin/Children'));
const SundayService = lazy(() => import('./components/admin/SundayService'));
const Visitors = lazy(() => import('./components/admin/Visitors'));
const AdminSermons = lazy(() => import('./components/admin/Sermons'));
const AdminEvents = lazy(() => import('./components/admin/Events'));
const AdminPrayers = lazy(() => import('./components/admin/Prayers'));
const AdminStatementOfFaith = lazy(() => import('./components/admin/StatementOfFaith'));
const AboutAdmin = lazy(() => import('./components/admin/AboutAdmin'));
const ChurchEstablishedAdmin = lazy(() => import('./components/admin/ChurchEstablishedAdmin'));
const ChurchImportanceAdmin = lazy(() => import('./components/admin/ChurchImportanceAdmin'));
const ChurchPurposeAdmin = lazy(() => import('./components/admin/ChurchPurposeAdmin'));
const HomeAdmin = lazy(() => import('./components/admin/HomeAdmin'));
const HeroAdmin = lazy(() => import('./components/admin/HeroAdmin'));
const JesusLessonsAdmin = lazy(() => import('./components/admin/JesusLessonsAdmin'));
const KindnessActs = lazy(() => import('./components/admin/KindnessActs'));
const DataView = lazy(() => import('./components/admin/DataView'));
const AdminChurchDepartment = lazy(() => import('./components/admin/ChurchDepartment'));
const K56GalleryAdmin = lazy(() => import('./components/admin/K56GalleryAdmin'));
const LiveAdmin = lazy(() => import('./components/admin/LiveAdmin'));
const AdminBlog = lazy(() => import('./components/admin/AdminBlog'));
const EmailAdmin = lazy(() => import('./components/admin/EmailAdmin'));

const AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/password-reset',
  '/admin-login',
  '/data-login',
  '/discipleship/login',
]);

const AppContent = () => {
  const location = useLocation();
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
        }, 4000);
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

  const pathname = location.pathname;
  const isAuthPage = AUTH_PATHS.has(pathname);
  const isAdminPage = pathname.startsWith('/admin');
  const isIctPage = pathname.startsWith('/ict-team');
  const isAcademyPage = pathname.startsWith('/academy');
  const isPresentationPage = pathname.startsWith('/presenter');
  const isLyricsStudioPage = pathname.startsWith('/lyrics-studio');

  const showLayout =
    !isAuthPage &&
    !isAdminPage &&
    !isAcademyPage &&
    !isIctPage &&
    !isPresentationPage &&
    !isLyricsStudioPage;

  const showCookieModal = !isPresentationPage && !isLyricsStudioPage;
  const showFloatingWidgets = !isPresentationPage && !isLyricsStudioPage;

  return (
    <div className={`app-container ${isAdminPage ? 'admin-layout' : ''}`}>
      {showCookieModal && <CookieModal />}
      <Notification
        message={notification.message}
        type={notification.type}
        onClose={handleCloseNotification}
      />
      {showFireworks && <FireworksComponent options={{ fullscreen: true }} />}
      {showLayout && <Navbar />}
      {showLayout && pathname !== '/' && (
        <div className="breadcrumb-container">
          <Breadcrumb />
        </div>
      )}

      <main className={showLayout ? 'content-with-navbar' : ''}>
        <ErrorBoundary>
          <Suspense fallback={<Skeleton />}>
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
              <Route path="/church-department-reader/:nameSlug" element={<ChurchDepartmentReader />} />
              <Route path="/church-importance/:titleSlug" element={<ChurchImportanceReader />} />
              <Route path="/k56-gallery" element={<K56GalleryPage />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/live" element={<Live />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:titleSlug" element={<BlogReader />} />
              <Route path="/give" element={<Give />} />
              <Route path="/churchproject" element={<ChurchProject />} />

              {/* Academy & studio routes */}
              <Route path="/academy" element={<Academy />} />
              <Route path="/academy/about" element={<AcademyAbout />} />
              <Route path="/academy/contact" element={<AcademyContact />} />
              <Route path="/academy/academics" element={<AcademyAcademics />} />
              <Route path="/academy/admissions" element={<AcademyAdmissions />} />
              
              {/* Academy Portal Routes */}
             <Route path="/academy/login" element={<AcademyLogin />} />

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
  path="/academy/student/*"
  element={
    <AcademyRoute allowedRoles={['student', 'admin']}>
      <StudentDashboard />
    </AcademyRoute>
  }
/>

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
                path="/admin/*"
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
          </Suspense>
        </ErrorBoundary>
      </main>

      {showLayout && <Footer />}
      {showFloatingWidgets && <MoveToTop />}
      {showFloatingWidgets && <InstallPWA />}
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