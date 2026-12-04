import React, { useState } from 'react';
import styles from '../../../styles/academy/teacher/TeacherLessonsTab.module.css';

const INITIAL_LESSON_FORM = {
  title: '',
  notes: '',
  type: 'lesson', // 'lesson' or 'homework'
  dueDate: '',
  file: null,
  totalPoints: '',
  submissionType: 'online', // 'online' or 'on_paper'
};

const TeacherLessonsTab = ({
  classes,
  selectedClassId,
  onSelectClass,
  lessons,
  onCreateLesson,
  saving,
}) => {
  const [form, setForm] = useState(INITIAL_LESSON_FORM);

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setForm((prev) => ({ ...prev, [name]: files[0] }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedClassId) {
      // Optionally, you can set an error message to inform the user
      console.error("No class selected");
      return;
    }

    const success = await onCreateLesson(form);
    if (success) {
      setForm(INITIAL_LESSON_FORM);
    }
  };

  return (
    <div className={styles.layout}>
      <div className={styles.lessonListContainer}>
        <h3>Class Content</h3>
        <div className={styles.classSelector}>
          <label htmlFor="class-select">Select Class:</label>
          <select
            id="class-select"
            value={selectedClassId || ''}
            onChange={(e) => onSelectClass(e.target.value)}
            disabled={classes.length === 0}
          >
            {classes.length > 0 ? (
              classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))
            ) : (
              <option>No classes found</option>
            )}
          </select>
        </div>

        {lessons.length === 0 ? (
          <p className={styles.noLessons}>No lessons or homework published for this class yet.</p>
        ) : (
          <ul className={styles.lessonList}>
            {lessons.map(lesson => (
              <li key={lesson.id} className={styles.lessonItem}>
                <div className={styles.lessonHeader}>
                  <span className={styles.lessonType}>{lesson.type}</span>
                  <h4 className={styles.lessonTitle}>{lesson.title}</h4>
                </div>
                <p className={styles.lessonNotes}>{lesson.notes}</p>
                {lesson.type === 'homework' && (
                  <div className={styles.lessonMeta}>
                    <span>Due: {lesson.dueDate}</span>
                    <span>Points: {lesson.totalPoints}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.formContainer}>
        <h3>Create New</h3>
        <form onSubmit={handleSubmit} className={styles.lessonForm}>
          <div className={styles.formGroup}>
            <label htmlFor="lesson-type">Type</label>
            <select id="lesson-type" name="type" value={form.type} onChange={handleChange}>
              <option value="lesson">Lesson</option>
              <option value="homework">Homework</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="lesson-title">Title *</label>
            <input
              id="lesson-title"
              name="title"
              type="text"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Introduction to Algebra"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="lesson-notes">Notes / Instructions</label>
            <textarea
              id="lesson-notes"
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows="4"
              placeholder="Provide a brief description or instructions..."
            />
          </div>

          {form.type === 'homework' && (
            <>
              <div className={styles.formGroup}>
                <label htmlFor="due-date">Due Date</label>
                <input
                  id="due-date"
                  name="dueDate"
                  type="date"
                  value={form.dueDate}
                  onChange={handleChange}
                />
              </div>
              <div className={styles.inlineGroup}>
                <div className={styles.formGroup}>
                  <label htmlFor="total-points">Total Points</label>
                  <input
                    id="total-points"
                    name="totalPoints"
                    type="number"
                    value={form.totalPoints}
                    onChange={handleChange}
                    placeholder="e.g. 100"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label htmlFor="submission-type">Submission Type</label>
                  <select
                    id="submission-type"
                    name="submissionType"
                    value={form.submissionType}
                    onChange={handleChange}
                  >
                    <option value="online">Online</option>
                    <option value="on_paper">On Paper</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="lesson-file">Attach File (Optional)</label>
            <input
              id="lesson-file"
              name="file"
              type="file"
              onChange={handleChange}
            />
          </div>

          <button type="submit" className={styles.submitButton} disabled={saving || !selectedClassId}>
            {saving ? 'Publishing...' : 'Publish'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default TeacherLessonsTab;
