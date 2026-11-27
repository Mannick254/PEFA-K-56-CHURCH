import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../supabaseClient';
import {
  Edit2,
  Trash2,
  Plus,
  X,
  Upload as UploadIcon,
  Link as LinkIcon,
  Calendar,
  MapPin,
  Type,
  CheckCircle2,
  AlertCircle,
  Search,
  Clock,
  Image as ImageIcon,
  Video,
} from 'lucide-react';
import styles from '../../styles/EventAdmin.module.css';
import Upload from './upload';

// Converts ISO / Supabase timestamp to local "YYYY-MM-DDTHH:mm" for <input type="datetime-local">
const formatForDateTimeInput = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Formats date & time safely across Safari, Firefox, Chrome, and mobile browsers
const formatDisplayDateTime = (dateString) => {
  if (!dateString) return 'TBD';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

const AdminEvents = () => {
  const initialFormState = {
    title: '',
    location: '',
    date: '',
    description: '',
    video_url: '',
    image_url: '',
  };

  const [events, setEvents] = useState([]);
  const [formData, setFormData] = useState(initialFormState);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'upcoming' | 'past'
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    setPreviewError(false);
  }, [formData.image_url]);

  const fetchEvents = async () => {
    setFetching(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: true });

    if (error) {
      showStatus('error', error.message);
    } else {
      setEvents(data || []);
    }
    setFetching(false);
  };

  const showStatus = (type, message) => {
    setStatus({ type, message });
    window.clearTimeout(window.__eventStatusTimer);
    window.__eventStatusTimer = window.setTimeout(() => {
      setStatus({ type: '', message: '' });
    }, 5000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.location.trim() || !formData.date) {
      showStatus('error', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);

    const parsedDate = new Date(formData.date);
    const payload = {
      title: formData.title.trim(),
      location: formData.location.trim(),
      date: Number.isNaN(parsedDate.getTime()) ? formData.date : parsedDate.toISOString(),
      description: formData.description.trim(),
      video_url: formData.video_url.trim() || null,
      image_url: formData.image_url.trim() || null,
    };

    const result = editingId
      ? await supabase.from('events').update(payload).eq('id', editingId).select()
      : await supabase.from('events').insert([payload]).select();

    if (result.error) {
      showStatus('error', result.error.message);
    } else {
      showStatus('success', `Event ${editingId ? 'updated' : 'published'} successfully!`);
      cancelEdit();
      fetchEvents();
    }
    setLoading(false);
  };

  const handleEdit = (event) => {
    setEditingId(event.id);
    setConfirmDeleteId(null);
    setFormData({
      title: event.title || '',
      location: event.location || '',
      date: formatForDateTimeInput(event.date),
      description: event.description || '',
      video_url: event.video_url || '',
      image_url: event.image_url || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    setLoading(true);
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) {
      showStatus('error', error.message);
    } else {
      showStatus('success', 'Event removed.');
      if (editingId === id) cancelEdit();
      setConfirmDeleteId(null);
      fetchEvents();
    }
    setLoading(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData(initialFormState);
    setPreviewError(false);
  };

  const filteredEvents = useMemo(() => {
    const now = Date.now();
    return events.filter((event) => {
      const eventTime = new Date(event.date).getTime();
      const isUpcoming = !Number.isNaN(eventTime) && eventTime >= now;

      if (filterTab === 'upcoming' && !isUpcoming) return false;
      if (filterTab === 'past' && isUpcoming) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = (event.title || '').toLowerCase().includes(q);
        const matchLoc = (event.location || '').toLowerCase().includes(q);
        return matchTitle || matchLoc;
      }
      return true;
    });
  }, [events, filterTab, searchQuery]);

  return (
    <div className={styles.adminContainer}>
      <header className={styles.header}>
        <div>
          <h1>Event Dashboard</h1>
          <p>Schedule and manage upcoming church events and gatherings.</p>
        </div>
      </header>

      {status.message && (
        <div
          role="alert"
          aria-live="polite"
          className={`${styles.alert} ${styles[status.type]}`}
        >
          {status.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{status.message}</span>
        </div>
      )}

      <section className={styles.formCard}>
        <div className={styles.cardHeader}>
          <div className={styles.iconCircle}>
            {editingId ? <Edit2 size={18} /> : <Plus size={18} />}
          </div>
          <h2>{editingId ? 'Edit Event Details' : 'Create New Event'}</h2>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGrid}>
            <div className={styles.inputGroup}>
              <label htmlFor="event-title">
                <Type size={15} /> Event Title
              </label>
              <input
                id="event-title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g. Annual Youth Conference"
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="event-location">
                <MapPin size={15} /> Location
              </label>
              <input
                id="event-location"
                name="location"
                type="text"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="Main Sanctuary or Online"
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="event-date">
                <Calendar size={15} /> Date & Time
              </label>
              <input
                id="event-date"
                name="date"
                type="datetime-local"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="event-video">
                <LinkIcon size={15} /> Promo / Video URL
              </label>
              <input
                id="event-video"
                name="video_url"
                type="url"
                value={formData.video_url}
                onChange={handleInputChange}
                placeholder="https://youtube.com/..."
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="event-description">Event Description</label>
            <textarea
              id="event-description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              rows="4"
              placeholder="Tell the congregation about this event..."
            />
          </div>

          <div className={styles.uploadSection}>
            <label className={styles.sectionLabel}>
              <UploadIcon size={15} /> Event Banner / Flyer
            </label>

            <div className={styles.uploadControls}>
              <Upload
                onUploadSuccess={(uploadInfo) =>
                  setFormData((prev) => ({ ...prev, image_url: uploadInfo.url }))
                }
              />
              <div className={styles.urlInputWrapper}>
                <span>OR PASTE URL</span>
                <input
                  type="url"
                  name="image_url"
                  placeholder="https://..."
                  value={formData.image_url}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {formData.image_url && !previewError && (
              <div className={styles.previewBox}>
                <img
                  src={formData.image_url}
                  alt=""
                  onError={() => setPreviewError(true)}
                />
                <button
                  type="button"
                  className={styles.removePreviewBtn}
                  onClick={() => setFormData((prev) => ({ ...prev, image_url: '' }))}
                  aria-label="Remove banner image"
                >
                  <X size={14} /> Remove Image
                </button>
              </div>
            )}
          </div>

          <div className={styles.formActions}>
            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? 'Saving...' : editingId ? 'Update Event' : 'Publish Event'}
            </button>
            {editingId && (
              <button type="button" className={styles.cancelBtn} onClick={cancelEdit}>
                <X size={16} /> Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className={styles.listSection}>
        <div className={styles.listTopBar}>
          <div className={styles.titleRow}>
            <h2>Manage Events</h2>
            <span className={styles.countBadge}>{filteredEvents.length}</span>
          </div>

          <div className={styles.controlsRow}>
            <div className={styles.filterTabs} role="tablist">
              {['all', 'upcoming', 'past'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={filterTab === tab}
                  className={`${styles.tabBtn} ${filterTab === tab ? styles.activeTab : ''}`}
                  onClick={() => setFilterTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div className={styles.searchBox}>
              <Search size={15} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or venue..."
                aria-label="Search events"
              />
            </div>
          </div>
        </div>

        {fetching ? (
          <div className={styles.emptyState}>Loading events...</div>
        ) : filteredEvents.length === 0 ? (
          <div className={styles.emptyState}>
            No matching events found. Add one above or adjust your filter.
          </div>
        ) : (
          <div className={styles.eventGrid}>
            {filteredEvents.map((event) => {
              const isUpcoming = new Date(event.date).getTime() >= Date.now();
              const isConfirmingDelete = confirmDeleteId === event.id;

              return (
                <article
                  key={event.id}
                  className={`${styles.eventCard} ${editingId === event.id ? styles.editingCard : ''}`}
                >
                  <div className={styles.eventThumb}>
                    {event.image_url ? (
                      <img
                        src={event.image_url}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className={styles.thumbFallback}>
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <span
                      className={`${styles.statusPill} ${
                        isUpcoming ? styles.upcomingPill : styles.pastPill
                      }`}
                    >
                      {isUpcoming ? 'Upcoming' : 'Past'}
                    </span>
                  </div>

                  <div className={styles.eventBody}>
                    <h3 className={styles.eventTitle}>{event.title}</h3>

                    <div className={styles.metaList}>
                      <span>
                        <Clock size={14} /> {formatDisplayDateTime(event.date)}
                      </span>
                      <span>
                        <MapPin size={14} /> {event.location}
                      </span>
                      {event.video_url && (
                        <span className={styles.videoTag}>
                          <Video size={14} /> Video linked
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={styles.cardActions}>
                    {isConfirmingDelete ? (
                      <div className={styles.confirmGroup}>
                        <button
                          type="button"
                          onClick={() => handleDelete(event.id)}
                          className={styles.confirmDeleteBtn}
                          disabled={loading}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className={styles.cancelDeleteBtn}
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEdit(event)}
                          className={styles.editBtn}
                          aria-label={`Edit ${event.title}`}
                        >
                          <Edit2 size={15} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(event.id)}
                          className={styles.deleteBtn}
                          aria-label={`Delete ${event.title}`}
                        >
                          <Trash2 size={15} />
                          <span>Delete</span>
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
    </div>
  );
};

export default AdminEvents;