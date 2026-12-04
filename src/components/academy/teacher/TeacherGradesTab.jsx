
import React from 'react';
import styles from '../../../styles/academy/teacher/TeacherGradesTab.module.css';

const TeacherGradesTab = ({
  students,
  gradeForm,
  onChange,
  onSubmit,
  saving,
  recentGrades,
}) => {
  return (
    <div className={styles.gradesLayout}>
      {/* Left Column: Grade Entry Form */}
      <div className={styles.formContainer}>
        <h3>Record Student Grade</h3>
        <form onSubmit={onSubmit} className={styles.gradeForm}>
          <div className={styles.formGroup}>
            <label htmlFor="grade-student">Student *</label>
            <select
              id="grade-student"
              name="studentId"
              required
              value={gradeForm.studentId}
              onChange={onChange}
            >
              <option value="">Select a student</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.fullName || st.full_name || st.name} (
                  {st.admissionNo || st.admission_no || st.id})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="grade-subject">Subject / Assessment *</label>
            <input
              id="grade-subject"
              name="subject"
              type="text"
              required
              value={gradeForm.subject}
              onChange={onChange}
              placeholder="e.g., Midterm Exam, English"
            />
          </div>

          <div className={styles.inlineGroup}>
            <div className={styles.formGroup}>
              <label htmlFor="grade-term">Term *</label>
              <select
                id="grade-term"
                name="term"
                required
                value={gradeForm.term}
                onChange={onChange}
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="grade-score">Score *</label>
              <input
                id="grade-score"
                name="score"
                type="number"
                step="0.5"
                min="0"
                required
                value={gradeForm.score}
                onChange={onChange}
                placeholder="e.g. 78"
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="grade-max">Out Of *</label>
              <input
                id="grade-max"
                name="maxScore"
                type="number"
                min="1"
                required
                value={gradeForm.maxScore}
                onChange={onChange}
                placeholder="100"
              />
            </div>
          </div>


          <div className={styles.formGroup}>
            <label htmlFor="grade-remarks">Remarks (Optional)</label>
            <textarea
              id="grade-remarks"
              name="remarks"
              value={gradeForm.remarks}
              onChange={onChange}
              placeholder="Provide some feedback for the student"
              rows="3"
            />
          </div>

          <button type="submit" className={styles.submitButton} disabled={saving}>
            {saving ? 'Submitting...' : 'Submit Grade'}
          </button>
        </form>
      </div>

      {/* Right Column: Recent Grades Table */}
      <div className={styles.recentGradesContainer}>
        <h3>Recently Recorded Grades</h3>
        {recentGrades.length === 0 ? (
          <p className={styles.noGrades}>No recent grades have been recorded.</p>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.recentGradesTable}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Term</th>
                  <th>Score</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {recentGrades.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <div className={styles.studentName}>{g.studentName || g.student_name || 'N/A'}</div>
                      <div className={styles.admissionNo}>{g.admissionNo}</div>
                    </td>
                    <td>{g.subject}</td>
                    <td>{g.term}</td>
                    <td>
                      <span className={styles.score}>{g.score}</span> / {g.maxScore ?? 100}
                    </td>
                    <td className={styles.remarks}>{g.remarks || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherGradesTab;
