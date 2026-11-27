import { Link } from 'react-router-dom';
import styles from '../styles/IctFooter.module.css';
import { FaFacebook, FaTwitter, FaInstagram, FaYoutube } from 'react-icons/fa';

const IctFooter = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerContent}>
        <div className={styles.aboutColumn}>
          <h3>About Us</h3>
          <p className={styles.footerText}>
            The PEFAK56 ICT Team is dedicated to leveraging technology to spread the gospel and support our church community.
          </p>
          <div className={styles.socials}>
            <a href="https://www.facebook.com/PEFAKawangware56" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={styles.socialLink}>
              <FaFacebook />
            </a>
            <a href="https://twitter.com/PEFAKawangware" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className={styles.socialLink}>
              <FaTwitter />
            </a>
            <a href="https://www.instagram.com/pefa_kawangware_56/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={styles.socialLink}>
              <FaInstagram />
            </a>
            <a href="https://www.youtube.com/@PEFAK56" target="_blank" rel="noopener noreferrer" aria-label="Youtube" className={styles.socialLink}>
              <FaYoutube />
            </a>
          </div>
        </div>

        <div className={styles.linksColumn}>
          <h3>Quick Links</h3>
          <ul className={styles.footerLinks}>
            <li><Link to="/ict-team/about" className={styles.footerLink}>About</Link></li>
            <li><Link to="/ict-team/contact" className={styles.footerLink}>Contact</Link></li>
            <li><Link to="/" className={styles.footerLink}>Main Church Site</Link></li>
          </ul>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <span>&copy; {currentYear} PEFAK56 ICT Team. All Rights Reserved.</span>
        <div>
          <Link to="/terms">Terms of Service</Link> | <Link to="/privacy">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
};

export default IctFooter;
