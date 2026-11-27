
import IctNavbar from '../../components/IctNavbar';
import IctFooter from '../../components/IctFooter';
import Seo from '../../components/Seo';
import styles from '../../styles/IctContact.modern.module.css';

const IctContact = () => {
  return (
    <div className={styles.pageWrapper}>
      <Seo
        title="Contact PEFAK56 ICT Team"
        description="Get in touch with the PEFA Kawangware 56 ICT Team. We're here to help with your technical needs and answer any questions."
        keywords="PEFAK56 ICT contact, church tech support, digital ministry help"
      />
      <IctNavbar />
      <main className={styles.mainContent}>
        <div className={styles.container}>
          <header className={styles.header}>
            <h1 className={styles.title}>Contact Us</h1>
            <p className={styles.subtitle}>
              Whether you have a project idea, a technical question, or just want to connect, our digital door is always open.
            </p>
          </header>
          <div className={styles.contactGrid}>
            <div className={styles.contactForm}>
              <h3>Send a Message</h3>
              <form>
                <div className={styles.formGroup}>
                  <label htmlFor="name">Name</label>
                  <input type="text" id="name" name="name" required />
                </div>
                <div className={styles.formGroup}>
                  <label htmlFor="email">Email</label>
                  <input type="email" id="email" name="email" required />
                </div>
                <div className={styles.formGroup}>
                  <label htmlFor="message">Message</label>
                  <textarea id="message" name="message" rows="5" required></textarea>
                </div>
                <button type="submit" className={styles.submitButton}>
                  Send Message
                </button>
              </form>
            </div>
            <div className={styles.contactInfo}>
              <h3>Contact Information</h3>
              <p>
                <strong>Email:</strong> ict@pefak56.org
              </p>
              <p>
                <strong>Phone:</strong> +254 759 871 145
              </p>
              <p>
                <strong>Location:</strong> PEFA Kawangware 56, Nairobi, Kenya
              </p>
            </div>
          </div>
        </div>
      </main>
      <IctFooter />
    </div>
  );
};

export default IctContact;
