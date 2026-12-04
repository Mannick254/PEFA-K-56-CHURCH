
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import styles from '../../../styles/academy/TPortal.module.css';

const StudentProfile = ({ student }) => {
  const [performanceResults, setPerformanceResults] = useState([]);
  const [resultForm, setResultForm] = useState({
    subject: '',
    term: 'Term 1',
    score: '',
    maxScore: '100',
    remarks: ''
  });
  const [loading, setLoading] = useState(false);

  const loadPerformanceResults = useCallback(async () => {
    if (!student) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('performance_results')
      .select('*')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false });
    if (!error) {
      setPerformanceResults(data);
    }
    setLoading(false);
  }, [student]);

  useEffect(() => {
    loadPerformanceResults();
  }, [loadPerformanceResults]);

  const handleResultFormChange = (e) => {
    setResultForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleResultSubmit = async (e) => {
    e.preventDefault();
    if (!resultForm.subject || !resultForm.score) {
        alert('Please fill in all fields');
        return;
    }
    setLoading(true);
    const { error } = await supabase.from('performance_results').insert([
      {
        student_id: student.id,
        ...resultForm
      }
    ]);

    if (!error) {
        setResultForm({
            subject: '',
            term: 'Term 1',
            score: '',
            maxScore: '100',
            remarks: ''
          });
      loadPerformanceResults();
    }
    setLoading(false);
  };

  return (
    <div className={styles.studentProfile}>
      <h2>{student.name}'s Profile</h2>
      <p><strong>Admission Number:</strong> {student.admission_number}</p>
      <p><strong>Grade:</strong> {student.grade}</p>

      <div className={styles.performanceResults}>
        <h3>Performance Results</h3>
        {performanceResults.length > 0 ? (
          <table className={styles.resultsTable}>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Term</th>
                <th>Score</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {performanceResults.map(result => (
                <tr key={result.id}>
                  <td>{result.subject}</td>
                  <td>{result.term}</td>
                  <td>{result.score}/{result.maxScore}</td>
                  <td>{result.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No performance results found for this student.</p>
        )}
      </div>

      <div className={styles.addResultForm}>
        <h3>Add New Result</h3>
        <form onSubmit={handleResultSubmit} className={styles.formGrid}>
          <input type="text" name="subject" value={resultForm.subject} onChange={handleResultFormChange} placeholder="Subject" required />
          <select name="term" value={resultForm.term} onChange={handleResultFormChange}>
            <option value="Term 1">Term 1</option>
            <option value="Term 2">Term 2</option>
            <option value="Term 3">Term 3</option>
          </select>
          <input type="number" name="score" value={resultForm.score} onChange={handleResultFormChange} placeholder="Score" required />
          <input type="number" name="maxScore" value={resultForm.maxScore} onChange={handleResultFormChange} placeholder="Max Score" />
          <textarea name="remarks" value={resultForm.remarks} onChange={handleResultFormChange} placeholder="Remarks"></textarea>
          <button type="submit" disabled={loading} className={styles.primaryBtn}>{loading ? 'Saving...' : 'Add Result'}</button>
        </form>
      </div>
    </div>
  );
};

export default StudentProfile;
