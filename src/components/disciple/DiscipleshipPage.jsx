import React from 'react';
import { supabase } from '../../supabaseClient';
import { useNavigate } from 'react-router-dom';
import styles from '../../styles/DiscipleshipPage.module.css';
import { toast } from 'react-hot-toast';

const DiscipleshipPage = () => {
  const user = supabase.auth.user();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('Logged out successfully!');
    navigate('/');
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h2>Welcome to the Discipleship Program</h2>
        <p>You are logged in as: {user?.email}</p>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
};

export default DiscipleshipPage;
