
import { useEffect, useState } from "react";
import { request } from "../services/api";

export default function AttendancePanel() {
  const [summary, setSummary] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [course, setCourse] = useState("all");

  const [studentId, setStudentId] = useState("");
  const [date, setDate] = useState(() => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    return new Date(today.getTime() - offset * 60000)
      .toISOString()
      .slice(0, 10);
  });
  const [status, setStatus] = useState("present");
  const [saving, setSaving] = useState(false);

  async function loadAttendance() {
    const data = await request("/attendance/summary");
    setSummary(data.summary || []);
  }

  async function loadStudents() {
    const data = await request("/students");
    setStudents(Array.isArray(data) ? data : data.students || []);
  }

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError("");

        await Promise.all([
          loadAttendance(),
          loadStudents()
        ]);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const selectedStudent = students.find(
    (student) => String(student.id) === studentId
  );

  async function handleSubmit(e) {
    e.preventDefault();

    if (!selectedStudent) {
      setError("Please select a student.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await request("/attendance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          studentId: Number(selectedStudent.id),
          course: selectedStudent.course,
          date,
          status
        })
      });

      setSuccess("Attendance recorded successfully!");

      await loadAttendance();

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const courses = [
    ...new Set(summary.map((item) => item.course))
  ];

  const filteredSummary =
    course === "all"
      ? summary
      : summary.filter((item) => item.course === course);

  const totalStudents = filteredSummary.length;

  const below75 = filteredSummary.filter(
    (item) => item.warning
  ).length;

  if (loading) {
    return <article className="panel">Loading attendance...</article>;
  }

  return (
    <section className="attendance-page">
      <h2>Attendance Overview</h2>
      <p>Monitor student attendance and identify students below 75%.</p>

      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}

      <article className="panel">
        <h3>Record Attendance</h3>

        <form className="attendance-form" onSubmit={handleSubmit}>
  <div className="attendance-field">
    <label htmlFor="attendance-student">Select Student</label>
    <select
      id="attendance-student"
      value={studentId}
      onChange={(e) => setStudentId(e.target.value)}
      required
    >
      <option value="">Choose a student</option>
      {students.map((student) => (
        <option key={student.id} value={student.id}>
          {student.name} - {student.course}
        </option>
      ))}
    </select>
  </div>

  <div className="attendance-course-info">
    <strong>Course:</strong> {selectedStudent?.course || "Select a student"}
  </div>

  <div className="attendance-field">
    <label htmlFor="attendance-date">Date</label>
    <input
      id="attendance-date"
      type="date"
      value={date}
      onChange={(e) => setDate(e.target.value)}
      required
    />
  </div>

  <div className="attendance-field">
    <label htmlFor="attendance-status">Attendance Status</label>
    <select
      id="attendance-status"
      value={status}
      onChange={(e) => setStatus(e.target.value)}
    >
      <option value="present">Present</option>
      <option value="absent">Absent</option>
    </select>
  </div>

  <button type="submit" disabled={saving || !studentId}>
    {saving ? "Saving..." : "Submit Attendance"}
  </button>
</form>
      </article>

      <div className="attendance-stats">
        <article className="panel">
          <h3>{totalStudents}</h3>
          <p>Students tracked</p>
        </article>

        <article className="panel">
          <h3>{below75}</h3>
          <p>Below 75% attendance</p>
        </article>

        <article className="panel">
          <h3>{totalStudents - below75}</h3>
          <p>Meeting attendance requirement</p>
        </article>
      </div>

      <article className="panel">
        <label htmlFor="attendance-course">Filter by course</label>

        <select
          id="attendance-course"
          value={course}
          onChange={(e) => setCourse(e.target.value)}
        >
          <option value="all">All courses</option>

          {courses.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </article>

      <article className="panel">
        <h3>Student Attendance</h3>

        {filteredSummary.length === 0 ? (
          <p>No attendance records found.</p>
        ) : (
          <div className="attendance-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Course</th>
                  <th>Total Classes</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Percentage</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredSummary.map((item) => (
                  <tr key={`${item.studentId}-${item.course}`}>
                    <td>{item.studentName || "Unknown"}</td>
                    <td>{item.studentId}</td>
                    <td>{item.course}</td>
                    <td>{item.totalClasses}</td>
                    <td>{item.presentClasses}</td>
                    <td>{item.absentClasses}</td>
                    <td>{item.attendancePercentage}%</td>
                    <td>
                      {item.warning ? (
                        <span className="attendance-warning">
                          Below 75%
                        </span>
                      ) : (
                        <span className="attendance-good">
                          Satisfactory
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
