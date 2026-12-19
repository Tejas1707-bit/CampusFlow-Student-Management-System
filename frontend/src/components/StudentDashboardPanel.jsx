import { useEffect, useState } from "react";
import { request } from "../services/api";

const TIMETABLE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function StudentDashboardPanel({ activeRoute, user, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    request("/students/me/dashboard").then((result) => {
      if (active) setData(result);
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  if (loading) return (
    <section className="role-dashboard student-dashboard-loading">
      <div className="dashboard-skeleton hero-skeleton" />
      <div className="dashboard-skeleton-grid"><div /><div /><div /></div>
      <article className="panel loading-panel"><span className="spinner" /> Loading student information...</article>
    </section>
  );
  if (error) return <div className="inline-error">{error}</div>;
  if (!data) return <div className="inline-error">Student dashboard data is unavailable.</div>;

  const showProfile = activeRoute === "profile";
  const showAttendance = activeRoute === "attendance";
  const showResults = activeRoute === "results";
  const showTimetable = activeRoute === "timetable";
  const presentClasses = data.attendance.records.filter((record) => record.status === "present").length;
  const absentClasses = data.attendance.records.filter((record) => record.status === "absent").length;
  const totalClasses = data.attendance.records.length;
  const averageMark = data.marks.length
    ? data.marks.reduce((total, mark) => total + Number(mark.percentage || (mark.maxMarks ? (mark.marks / mark.maxMarks) * 100 : 0)), 0) / data.marks.length
    : 0;
  const highestMark = data.marks.length
    ? Math.max(...data.marks.map((mark) => Number(mark.percentage || (mark.maxMarks ? (mark.marks / mark.maxMarks) * 100 : 0))))
    : 0;
  const pageKicker = showProfile ? "ACCOUNT" : showAttendance ? "ATTENDANCE" : showResults ? "ACADEMIC RESULTS" : showTimetable ? "SCHEDULE" : "STUDENT OVERVIEW";
  const timetableDays = [...TIMETABLE_DAYS, ...([...new Set(data.timetable.map((entry) => entry.day).filter((day) => day && !TIMETABLE_DAYS.includes(day)))].sort())];
  const todayName = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date());

  return (
    <section className="role-dashboard student-dashboard-page">
      <section className="role-hero student-role-hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> {pageKicker}</div>
          <h1>{showProfile ? "My profile" : showAttendance ? "My attendance" : showResults ? "My marks & results" : showTimetable ? "My Timetable" : `Welcome back, ${data.student.name}.`}</h1>
          <p className="page-subtitle">{showProfile ? "A clear overview of your linked CampusFlow account." : showAttendance ? "Track your recorded classes and attendance status." : showResults ? "Review subject-wise performance and grades." : showTimetable ? "View your weekly class schedule" : "Here is a snapshot of your academic activity."}</p>
        </div>
        <span className="role-hero-badge">STUDENT</span>
      </section>

      {!showProfile && !showAttendance && !showResults && !showTimetable && (
        <>
          <div className="stats-grid role-stats student-stats">
            <article className="stat-card stat-card-lime"><div className="stat-top"><span>Attendance</span><span className="stat-icon">%</span></div><div className="stat-value">{data.attendance.percentage}%</div><div className="stat-foot"><span className="stat-foot-dot" />{data.attendance.warning ? "Below 75% — attention needed" : "Current attendance"}</div></article>
            <article className="stat-card stat-card-white"><div className="stat-top"><span>Results</span><span className="stat-icon">#</span></div><div className="stat-value">{data.marks.length}</div><div className="stat-foot"><span className="stat-foot-dot" />Subject records available</div></article>
            <article className="stat-card stat-card-peach"><div className="stat-top"><span>Classes scheduled</span><span className="stat-icon">#</span></div><div className="stat-value">{data.timetable.length}</div><div className="stat-foot"><span className="stat-foot-dot" />Entries for your course</div></article>
          </div>
          {data.attendance.warning && <div className="attendance-warning">Your attendance is below 75%. Please improve your attendance record.</div>}
          <article className="panel student-quick-access">
            <div className="panel-heading"><div><div className="section-kicker">QUICK ACCESS</div><h2>My CampusFlow</h2></div></div>
            <div className="student-quick-grid">
              <button onClick={() => onNavigate?.("attendance")}><span className="quick-action-icon">%</span><span><strong>Attendance</strong><small>Review attendance and class status</small></span></button>
              <button onClick={() => onNavigate?.("results")}><span className="quick-action-icon peach">A</span><span><strong>Results</strong><small>View marks, percentages and grades</small></span></button>
              <button onClick={() => onNavigate?.("timetable")}><span className="quick-action-icon white">▦</span><span><strong>Timetable</strong><small>Check your course schedule</small></span></button>
            </div>
          </article>
          <div className="student-overview-grid">
            <article className="panel student-profile-card">
              <div className="panel-heading"><div><div className="section-kicker">STUDENT PROFILE</div><h2>{data.student.name}</h2></div></div>
              <dl className="student-profile-details">
                <div><dt>Username</dt><dd>{user.username}</dd></div>
                <div><dt>Student ID</dt><dd>{data.student.id}</dd></div>
                <div><dt>Course</dt><dd>{data.student.course}</dd></div>
                <div><dt>Age</dt><dd>{data.student.age} years</dd></div>
              </dl>
              <button className="button button-soft" onClick={() => onNavigate?.("profile")}>View full profile</button>
            </article>
            <article className="panel student-upcoming-panel">
              <div className="panel-heading"><div><div className="section-kicker">AT A GLANCE</div><h2>Academic summary</h2></div></div>
              <div className="student-summary-rows">
                <div><span>Present classes</span><strong>{presentClasses}</strong></div>
                <div><span>Absent classes</span><strong>{absentClasses}</strong></div>
                <div><span>Subjects with results</span><strong>{data.marks.length}</strong></div>
              </div>
            </article>
          </div>
        </>
      )}

      {showProfile && (
        <article className="panel role-profile-card student-profile-full">
          <div className="profile-hero role-profile-hero"><span className="profile-avatar large">{data.student.name?.slice(0, 2).toUpperCase()}</span><div><strong>{data.student.name}</strong><span>Student · {data.student.course}</span></div></div>
          <dl className="profile-details role-profile-details">
            <div><dt>Name</dt><dd>{data.student.name}</dd></div>
            <div><dt>Username</dt><dd>{user.username}</dd></div>
            <div><dt>Student ID</dt><dd>{data.student.id}</dd></div>
            <div><dt>Course</dt><dd>{data.student.course}</dd></div>
            <div><dt>Age</dt><dd>{data.student.age} years</dd></div>
          </dl>
        </article>
      )}
      {showAttendance && (
        <article className="panel student-data-panel">
          <div className="panel-heading"><div><div className="section-kicker">ATTENDANCE OVERVIEW</div><h2>{data.attendance.percentage}% overall</h2></div></div>
          <div className="student-page-stats">
            <article><span>Overall attendance</span><strong>{data.attendance.percentage}%</strong><small>Across recorded classes</small></article>
            <article><span>Present classes</span><strong>{presentClasses}</strong><small>Classes marked present</small></article>
            <article><span>Absent classes</span><strong>{absentClasses}</strong><small>Classes marked absent</small></article>
            <article><span>Total classes</span><strong>{totalClasses}</strong><small>All recorded classes</small></article>
          </div>
          {data.attendance.warning && <div className="attendance-warning">Below 75% attendance warning</div>}
          {data.attendance.records.length ? (
            <div className="attendance-table-wrapper student-attendance-records" role="region" aria-label="Attendance records" tabIndex="0">
              <table>
                <thead>
                  <tr><th scope="col">Date</th><th scope="col">Course</th><th scope="col">Status</th></tr>
                </thead>
                <tbody>
                  {data.attendance.records.map((record) => (
                    <tr key={record._id}>
                      <td>{record.date}</td>
                      <td>{record.course}</td>
                      <td><span className={`status-chip ${record.status}`}>{record.status === "present" ? "Present" : "Absent"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="professional-empty-state"><strong>No attendance records</strong><span>Your recorded attendance will appear here.</span></div>}
        </article>
      )}
      {showResults && (
        <article className="panel student-data-panel">
          <div className="panel-heading"><div><div className="section-kicker">SUBJECT PERFORMANCE</div><h2>Marks & grades</h2></div></div>
          <div className="student-page-stats results-page-stats">
            <article><span>Subjects</span><strong>{data.marks.length}</strong><small>Results recorded</small></article>
            <article><span>Average percentage</span><strong>{averageMark.toFixed(1)}%</strong><small>Across subject results</small></article>
            <article><span>Highest percentage</span><strong>{highestMark.toFixed(1)}%</strong><small>Best subject result</small></article>
          </div>
          {data.marks.length ? <div className="attendance-table-wrapper"><table><thead><tr><th>Course</th><th>Subject</th><th>Obtained marks</th><th>Maximum marks</th><th>Percentage</th><th>Grade</th></tr></thead><tbody>{data.marks.map((mark) => <tr key={mark._id}><td>{mark.course}</td><td>{mark.subject}</td><td>{mark.marks}</td><td>{mark.maxMarks}</td><td>{mark.percentage}%</td><td><span className="grade-chip">{mark.grade}</span></td></tr>)}</tbody></table></div> : <div className="professional-empty-state"><strong>No marks records</strong><span>Your subject results will appear here.</span></div>}
        </article>
      )}
      {showTimetable && (
        <section className="student-timetable-page">
          <div className="student-timetable-course">
            <span className="student-timetable-course-icon">▦</span>
            <div><span>Current course</span><strong>{data.student.course}</strong></div>
          </div>

          {data.timetable.length ? (
            <div className="student-week-timetable">
              {timetableDays.map((day) => {
                const dayEntries = data.timetable
                  .filter((entry) => entry.day === day)
                  .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)));
                if (!dayEntries.length) return null;

                return (
                  <section className={`student-timetable-day ${day === todayName ? "is-today" : ""}`} key={day}>
                    <header>
                      <h2>{day}</h2>
                      {day === todayName && <span>Today</span>}
                    </header>
                    <div className="student-timetable-classes">
                      {dayEntries.map((entry) => (
                        <article className="student-timetable-class" key={entry._id}>
                          <div className="student-timetable-time">
                            <span className="student-timetable-clock" aria-hidden="true">◷</span>
                            <strong>{entry.startTime}–{entry.endTime}</strong>
                          </div>
                          <div className="student-timetable-class-main">
                            <h3>{entry.subject}</h3>
                            <div className="student-timetable-meta">
                              <span><small>Course</small>{entry.course || data.student.course}</span>
                              <span><small>Teacher</small>{entry.teacher?.username || "Not assigned"}</span>
                              <span><small>Room</small>{entry.room || "—"}</span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="professional-empty-state timetable-empty student-timetable-empty">
              <span className="empty-state-icon">▦</span>
              <strong>No timetable entries</strong>
              <span>There are no scheduled classes for your course yet.</span>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
