import { useEffect, useState } from "react";
import { request } from "../services/api";

export default function ReportsPanel() {
  const [reports, setReports] = useState(null);
  const [course, setCourse] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(selectedCourse = course) {
    setLoading(true);
    setError("");
    try {
      const data = await request(`/reports${selectedCourse ? `?course=${encodeURIComponent(selectedCourse)}` : ""}`);
      setReports(data.reports);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(""); }, []);

  async function download(type) {
    try {
      const data = await request(`/reports/export?type=${type}${course ? `&course=${encodeURIComponent(course)}` : ""}`);
      const url = URL.createObjectURL(new Blob([data.csv], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = data.filename;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError.message);
    }
  }

  if (loading) return <article className="panel">Loading reports...</article>;

  return (
    <section className="reports-page">
      <h2>Reports & Analytics</h2>
      <p>MongoDB-backed institutional and academic statistics.</p>
      {error && <div className="inline-error">{error}</div>}
      {reports && (
        <>
          <div className="report-filter">
            <label>Course
              <select value={course} onChange={(e) => { setCourse(e.target.value); load(e.target.value); }}>
                <option value="">All courses</option>
                {reports.courseCounts.map((item) => <option key={item.course} value={item.course}>{item.course}</option>)}
              </select>
            </label>
            <div>
              <button className="button button-soft" onClick={() => download("attendance")}>Download attendance CSV</button>
              <button className="button button-soft" onClick={() => download("marks")}>Download marks CSV</button>
            </div>
          </div>
          <div className="reports-stats">
            <article className="panel"><span>Total students</span><strong>{reports.totalStudents}</strong></article>
            <article className="panel"><span>Total teachers</span><strong>{reports.totalTeachers}</strong></article>
            <article className="panel"><span>Below 75% attendance</span><strong>{reports.attendance.below75}</strong></article>
            <article className="panel"><span>Average attendance</span><strong>{reports.attendance.averagePercentage}%</strong></article>
            <article className="panel"><span>Pass</span><strong>{reports.passFail.pass}</strong></article>
            <article className="panel"><span>Fail</span><strong>{reports.passFail.fail}</strong></article>
          </div>
          <div className="report-panels">
            <article className="panel">
              <h3>Course-wise students</h3>
              {reports.courseCounts.length ? reports.courseCounts.map((item) => (
                <div className="report-bar-row" key={item.course}><span>{item.course}</span><div><i style={{ width: `${Math.max(8, item.students * 10)}%` }} /></div><strong>{item.students}</strong></div>
              )) : <p>No student records found.</p>}
            </article>
            <article className="panel">
              <h3>Grade distribution</h3>
              {Object.keys(reports.gradeDistribution).length ? Object.entries(reports.gradeDistribution).map(([grade, count]) => (
                <div className="report-bar-row" key={grade}><span>{grade}</span><div><i style={{ width: `${Math.max(8, count * 12)}%` }} /></div><strong>{count}</strong></div>
              )) : <p>No marks records found.</p>}
            </article>
          </div>
        </>
      )}
    </section>
  );
}
