import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

const ROLE_HOME = {
  admin: '/academy/admin',
  teacher: '/academy/teacher',
  student: '/academy/student',
};

const AcademyRoute = ({ children, allowedRoles }) => {
  const location = useLocation();
  const token = localStorage.getItem('academyToken');

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('academyUser') || 'null');
  } catch {
    user = null;
  }

  if (!token || !user) {
    return <Navigate to="/academy/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect logged-in user to their own dashboard instead of another role's area
    return <Navigate to={ROLE_HOME[user.role] || '/academy/login'} replace />;
  }

  return children;
};

export default AcademyRoute;