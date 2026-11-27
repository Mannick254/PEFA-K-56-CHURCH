import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import {
  GraduationCap,
  Megaphone,
  UserPlus,
  Plus,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Search,
  Phone,
  BookOpen,
  Calendar,
  Upload as UploadIcon,
  Image as ImageIcon,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import styles from '../../styles/academy/AcademyAdmin.module.css';
import Upload from '../../components/admin/upload';

const GRADE_LEVELS = [
  'Playgroup',
  'PP1 / PP2 (Preschool)',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
];

const ANNOUNCEMENT_CATEGORIES = [
  'Admissions',
  'Term Dates',
  'Academics',
  'General Notice',
];

const formatDisplayDate = (dateString) => {
  if (!dateString) return 'Recent';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

const readStoredAdmin = () => {
  try {
    return JSON.parse(localStorage.getItem('academyUser') || 'null');
  } catch {
    return null;
  }
};

const AdminAcademy = () => {
  const navigate = useNavigate();

  const initialNoticeState = {
    title: '',
    category: 'Admissions',
    target_grade: 'All Grades',
    summary: '',
    image_url: '',
  };

  const [activeSection, setActiveSection] = useState('notices'); // 'notices' | 'admissions'
  const [adminProfile, setAdminProfile] = useState(readStoredAdmin);

  // School Announcements / Updates State
  const [notices, setNotices] = useState([]);
  const [noticeForm, setNoticeForm] = useState(initialNoticeState);
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [noticeFilter, setNoticeFilter] = useState('All');

  // Admissions Inquiries State
  const [admissions, setAdmissions] = useState([]);
  const [admissionFilter, setAdmissionFilter] = useState('all'); // 'all' | 'pending' | 'admitted'

  // Shared UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [confirmDeleteKey, setConfirmDeleteKey] = useState(null);
  const [previewBroken, setPreviewBroken] = useState(false);

  const showStatus = useCallback((type, message) => {
    setStatus({ type, message });
    window.clearTimeout(window.__academyPortalTimer);
    window.__academyPortalTimer = window.setTimeout(() => {
      setStatus({ type: '', message: '' });
    }, 5000);
  }, []);

  const loadPortalData = useCallback(async () => {
    setFetching(true);

    const [noticesRes, admissionsRes] = await Promise.all([
      supabase
        .from('academy_notices')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('academy_admissions')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    if (noticesRes.error) {
      showStatus('error', noticesRes.error.message);
    } else {
      setNotices(noticesRes.data || []);
    }

    if (!admissionsRes.error) {
      setAdmissions(admissionsRes.data || []);
    }

    setFetching(false);
  }, [showStatus]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active || !data?.user) return;
      setAdminProfile((prev) => ({
        ...(prev || {}),
        email: prev?.email || data.user.email || '',
        fullName:
          prev?.fullName || data.user.user_metadata?.full_name || 'Academy Admin',
      }));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setPreviewBroken(false);
  }, [noticeForm.image_url]);

  const handleSignOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut().catch(() => {});
    localStorage.removeItem('academyToken');
    localStorage.removeItem('academyUser');
    navigate('/academy/login', { replace: true });
  };

  const handleNoticeChange = (e) => {
    const { name, value } = e.target;
    setNoticeForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeForm(initialNoticeState);
    setPreviewBroken(false);
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.summary.trim()) {
      showStatus('error', 'Please enter a headline and notice details.');
      return;
    }

    setLoading(true);

    const payload = {
      title: noticeForm.title.trim(),
      category: noticeForm.category,
      target_grade: noticeForm.target_grade,
      summary: noticeForm.summary.trim(),
      image_url: noticeForm.image_url.trim() || null,
    };

    const result = editingNoticeId
      ? await supabase
          .from('academy_notices')
          .update(payload)
          .eq('id', editingNoticeId)
          .select()
      : await supabase.from('academy_notices').insert([payload]).select();

    if (result.error) {
      showStatus('error', result.error.message);
    } else {
      showStatus(
        'success',
        `Academy notice ${editingNoticeId ? 'updated' : 'published'}.`
      );
      resetNoticeForm();
      loadPortalData();
    }

    setLoading(false);
  };

  const handleEditNotice = (notice) => {
    setActiveSection('notices');
    setEditingNoticeId(notice.id);
    setConfirmDeleteKey(null);
    setNoticeForm({
      title: notice.title || '',
      category: notice.category || 'Admissions',
      target_grade: notice.target_grade || 'All Grades',
      summary: notice.summary || '',
      image_url: notice.image_url || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteNotice = async (id) => {
    setLoading(true);
    const { error } = await supabase.from('academy_notices').delete().eq('id', id);
    if (error) {
      showStatus('error', error.message);
    } else {
      showStatus('success', 'Academy notice deleted.');
      if (editingNoticeId === id) resetNoticeForm();
      setConfirmDeleteKey(null);
      loadPortalData();
    }
    setLoading(false);
  };

  const handleUpdateAdmissionStatus = async (id, nextStatus) => {
    setLoading(true);
    const { error } = await supabase
      .from('academy_admissions')
      .update({ status: nextStatus })
      .eq('id', id);

    if (error) {
      showStatus('error', error.message);
    } else {
      showStatus('success', `Application marked as ${nextStatus}.`);
      loadPortalData();
    }
    setLoading(false);
  };

  const handleDeleteAdmission = async (id) => {
    setLoading(true);
    const { error } = await supabase
      .from('academy_admissions')
      .delete()
      .eq('id', id);

    if (error) {
      showStatus('error', error.message);
    } else {
      showStatus('success', 'Admission record removed.');
      setConfirmDeleteKey(null);
      loadPortalData();
    }
    setLoading(false);
  };

  const filteredNotices = useMemo(() => {
    return notices.filter((item) => {
      if (noticeFilter !== 'All' && item.category !== noticeFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        (item.target_grade || '').toLowerCase().includes(q)
      );
    });
  }, [notices, noticeFilter, searchQuery]);

  const filteredAdmissions = useMemo(() => {
    return admissions.filter((item) => {
      const itemStatus = (item.status || 'pending').toLowerCase();
      if (admissionFilter !== 'all' && itemStatus !== admissionFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (item.learner_name || '').toLowerCase().includes(q) ||
        (item.parent_name || '').toLowerCase().includes(q) ||
        (item.grade_level || '').toLowerCase().includes(q) ||
        (item.phone || '').toLowerCase().includes(q)
      );
    });
  }, [admissions, admissionFilter, searchQuery]);

  const pendingCount = admissions.filter(
    (a) => (a.status || 'pending').toLowerCase() === 'pending'
  ).length;

  const adminDisplayName =
    adminProfile?.fullName || adminProfile?.email || 'Administrator';

  return (
    <div className={styles.portalWrap}>
      <nav className={styles.fixedNavbar} aria-label="Admin primary navigation">
        <div className={styles.navInner}>
          <div className={styles.navBrand}>
            <span className={styles.navBrandMark}>
              <GraduationCap size={18} />
            </span>
            <div className={styles.navBrandText}>
              <span className={styles.navTitle}>FiftySix Academy</span>
              <span className={styles.navSubtitle}>Admin Console</span>
            </div>
          </div>

          <div className={styles.navTabs} role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'notices'}
              className={`${styles.navTabBtn} ${
                activeSection === 'notices' ? styles.navTabActive : ''
              }`}
              onClick={() => {
                setActiveSection('notices');
                setSearchQuery('');
              }}
            >
              <Megaphone size={15} />
              <span>Notices</span>
              <span className={styles.navBadge}>{notices.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'admissions'}
              className={`${styles.navTabBtn} ${
                activeSection === 'admissions' ? styles.navTabActive : ''
              }`}
              onClick={() => {
                setActiveSection('admissions');
                setSearchQuery('');
              }}
            >
              <UserPlus size={15} />
              <span>Admissions</span>
              <span className={styles.navBadge}>{pendingCount}</span>
            </button>
          </div>

          <div className={styles.navActions}>
            <span className={styles.adminChip} title={adminDisplayName}>
              {adminDisplayName}
            </span>

            <Link to="/academy" className={styles.navLinkBtn}>
              <span>Academy</span>
              <ExternalLink size={14} />
            </Link>

            <button
              type="button"
              className={styles.logoutBtn}
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut size={14} />
              <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </nav>

      <main className={styles.pageContent}>
        <header className={styles.topBanner}>
          <div className={styles.brandGroup}>
            <span className={styles.badge}>KAWANGWARE 56 • CBC PORTAL</span>
            <h1>PEFA FiftySix Academy Admin</h1>
            <p>Manage school notices, academic updates, and learner admissions.</p>
          </div>
        </header>

        {status.message && (
          <div
            role="alert"
            aria-live="polite"
            className={`${styles.alert} ${styles[status.type]}`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {activeSection === 'notices' ? (
          <>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <span className={styles.iconBox}>
                  {editingNoticeId ? <Edit2 size={18} /> : <Plus size={18} />}
                </span>
                <h2>
                  {editingNoticeId ? 'Edit Academy Notice' : 'Publish Academy Notice'}
                </h2>
              </div>

              <form onSubmit={handleNoticeSubmit} className={styles.form}>
                <div className={styles.gridTwo}>
                  <div className={styles.field}>
                    <label htmlFor="notice-title">Notice Headline</label>
                    <input
                      id="notice-title"
                      name="title"
                      type="text"
                      value={noticeForm.title}
                      onChange={handleNoticeChange}
                      placeholder="e.g. Term 1 CBC Admissions Open"
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="notice-category">Category</label>
                    <select
                      id="notice-category"
                      name="category"
                      value={noticeForm.category}
                      onChange={handleNoticeChange}
                    >
                      {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="notice-grade">
                      <GraduationCap size={15} /> Target Class / Level
                    </label>
                    <select
                      id="notice-grade"
                      name="target_grade"
                      value={noticeForm.target_grade}
                      onChange={handleNoticeChange}
                    >
                      <option value="All Grades">
                        All Grades (Playgroup – Grade 6)
                      </option>
                      {GRADE_LEVELS.map((grade) => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="notice-image">Banner / Flyer URL</label>
                    <input
                      id="notice-image"
                      name="image_url"
                      type="url"
                      value={noticeForm.image_url}
                      onChange={handleNoticeChange}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="notice-summary">Details & Instructions</label>
                  <textarea
                    id="notice-summary"
                    name="summary"
                    rows="3"
                    value={noticeForm.summary}
                    onChange={handleNoticeChange}
                    placeholder="Share admissions dates, required documents, or school updates..."
                    required
                  />
                </div>

                <div className={styles.uploadBox}>
                  <span className={styles.uploadLabel}>
                    <UploadIcon size={14} /> Upload School Poster / Photo
                  </span>
                  <Upload
                    onUploadSuccess={(info) =>
                      setNoticeForm((prev) => ({ ...prev, image_url: info.url }))
                    }
                  />
                  {noticeForm.image_url && !previewBroken && (
                    <div className={styles.previewWrap}>
                      <img
                        src={noticeForm.image_url}
                        alt=""
                        onError={() => setPreviewBroken(true)}
                      />
                      <button
                        type="button"
                        className={styles.clearImgBtn}
                        onClick={() =>
                          setNoticeForm((prev) => ({ ...prev, image_url: '' }))
                        }
                      >
                        <X size={13} /> Clear
                      </button>
                    </div>
                  )}
                </div>

                <div className={styles.formBtns}>
                  <button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={loading}
                  >
                    {loading
                      ? 'Saving...'
                      : editingNoticeId
                      ? 'Save Changes'
                      : 'Publish Notice'}
                  </button>
                  {editingNoticeId && (
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={resetNoticeForm}
                    >
                      <X size={15} /> Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className={styles.panel}>
              <div className={styles.toolbar}>
                <div className={styles.toolbarLeft}>
                  <h2>Published Academy Notices</h2>
                  <span className={styles.countPill}>{filteredNotices.length}</span>
                </div>

                <div className={styles.toolbarRight}>
                  <div className={styles.pills}>
                    {['All', ...ANNOUNCEMENT_CATEGORIES].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`${styles.pillBtn} ${
                          noticeFilter === cat ? styles.pillActive : ''
                        }`}
                        onClick={() => setNoticeFilter(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className={styles.searchWrap}>
                    <Search size={15} />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search notices or grade..."
                      aria-label="Search academy notices"
                    />
                  </div>
                </div>
              </div>

              {fetching ? (
                <div className={styles.emptyBox}>Loading academy notices...</div>
              ) : filteredNotices.length === 0 ? (
                <div className={styles.emptyBox}>No notices match your filter.</div>
              ) : (
                <div className={styles.cardGrid}>
                  {filteredNotices.map((notice) => {
                    const deleteKey = `notice-${notice.id}`;
                    const confirming = confirmDeleteKey === deleteKey;

                    return (
                      <article key={notice.id} className={styles.itemCard}>
                        <div className={styles.thumb}>
                          {notice.image_url ? (
                            <img
                              src={notice.image_url}
                              alt=""
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className={styles.thumbEmpty}>
                              <ImageIcon size={20} />
                            </div>
                          )}
                          <span className={styles.catBadge}>{notice.category}</span>
                        </div>

                        <div className={styles.cardContent}>
                          <h3>{notice.title}</h3>
                          <p className={styles.summaryText}>{notice.summary}</p>
                          <div className={styles.metaRow}>
                            <span>
                              <BookOpen size={13} />{' '}
                              {notice.target_grade || 'All Grades'}
                            </span>
                            <span>
                              <Calendar size={13} />{' '}
                              {formatDisplayDate(notice.created_at)}
                            </span>
                          </div>
                        </div>

                        <div className={styles.cardFooter}>
                          {confirming ? (
                            <div className={styles.confirmRow}>
                              <button
                                type="button"
                                className={styles.dangerConfirm}
                                onClick={() => handleDeleteNotice(notice.id)}
                                disabled={loading}
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={() => setConfirmDeleteKey(null)}
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                className={styles.editAction}
                                onClick={() => handleEditNotice(notice)}
                              >
                                <Edit2 size={14} /> Edit
                              </button>
                              <button
                                type="button"
                                className={styles.deleteAction}
                                onClick={() => setConfirmDeleteKey(deleteKey)}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : (
          <section className={styles.panel}>
            <div className={styles.toolbar}>
              <div className={styles.toolbarLeft}>
                <h2>Learner Admissions Applications</h2>
                <span className={styles.countPill}>{filteredAdmissions.length}</span>
              </div>

              <div className={styles.toolbarRight}>
                <div className={styles.pills}>
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'pending', label: 'Pending' },
                    { id: 'admitted', label: 'Admitted' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`${styles.pillBtn} ${
                        admissionFilter === tab.id ? styles.pillActive : ''
                      }`}
                      onClick={() => setAdmissionFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className={styles.searchWrap}>
                  <Search size={15} />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search learner, parent, or grade..."
                    aria-label="Search admissions"
                  />
                </div>
              </div>
            </div>

            {fetching ? (
              <div className={styles.emptyBox}>Loading admissions...</div>
            ) : filteredAdmissions.length === 0 ? (
              <div className={styles.emptyBox}>No admissions records found.</div>
            ) : (
              <div className={styles.cardGrid}>
                {filteredAdmissions.map((item) => {
                  const currentStatus = (item.status || 'pending').toLowerCase();
                  const deleteKey = `adm-${item.id}`;
                  const confirming = confirmDeleteKey === deleteKey;

                  return (
                    <article key={item.id} className={styles.itemCard}>
                      <div className={styles.cardContent}>
                        <div className={styles.rowTop}>
                          <h3>{item.learner_name || 'Applicant'}</h3>
                          <span
                            className={`${styles.statusTag} ${
                              currentStatus === 'admitted'
                                ? styles.admittedTag
                                : styles.pendingTag
                            }`}
                          >
                            {currentStatus}
                          </span>
                        </div>

                        <div className={styles.metaRow}>
                          <span>
                            <GraduationCap size={14} />{' '}
                            {item.grade_level || 'Grade TBD'}
                          </span>
                          <span>Parent/Guardian: {item.parent_name || '—'}</span>
                          {item.phone && (
                            <span>
                              <Phone size={13} /> {item.phone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className={styles.cardFooter}>
                        {confirming ? (
                          <div className={styles.confirmRow}>
                            <button
                              type="button"
                              className={styles.dangerConfirm}
                              onClick={() => handleDeleteAdmission(item.id)}
                              disabled={loading}
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              className={styles.secondaryBtn}
                              onClick={() => setConfirmDeleteKey(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            {currentStatus !== 'admitted' ? (
                              <button
                                type="button"
                                className={styles.approveAction}
                                onClick={() =>
                                  handleUpdateAdmissionStatus(item.id, 'admitted')
                                }
                                disabled={loading}
                              >
                                Admit
                              </button>
                            ) : (
                              <button
                                type="button"
                                className={styles.editAction}
                                onClick={() =>
                                  handleUpdateAdmissionStatus(item.id, 'pending')
                                }
                                disabled={loading}
                              >
                                Set Pending
                              </button>
                            )}
                            <button
                              type="button"
                              className={styles.deleteAction}
                              onClick={() => setConfirmDeleteKey(deleteKey)}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default AdminAcademy;