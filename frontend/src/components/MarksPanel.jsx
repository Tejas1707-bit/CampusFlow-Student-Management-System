
import { useEffect, useState } from "react";
import { request } from "../services/api";

function calculateGrade(percentage) {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 40) return "D";
  return "F";
}

export default function MarksPanel() {
  const [marksList, setMarksList] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [course, setCourse] = useState("all");
  const [saving, setSaving] = useState(false);

  const [studentId, setStudentId] = useState("");
  const [subject, setSubject] = useState("");
  const [marks, setMarks] = useState("");
  const [maxMarks, setMaxMarks] = useState("100");

  async function loadMarks() {
    const data = await request("/marks");
    setMarksList(data.marks || []);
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

        await Promise.all([loadMarks(), loadStudents()]);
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

    const obtainedMarks = Number(marks);
    const maximumMarks = Number(maxMarks);

    if (
      !subject.trim() ||
      marks === "" ||
      maxMarks === "" ||
      !Number.isFinite(obtainedMarks) ||
      !Number.isFinite(maximumMarks) ||
      maximumMarks <= 0 ||
      obtainedMarks < 0 ||
      obtainedMarks > maximumMarks
    ) {
      setError("Please enter valid marks and maximum marks.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await request("/marks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          studentId: Number(selectedStudent.id),
          course: selectedStudent.course,
          subject: subject.trim(),
          marks: obtainedMarks,
          maxMarks: maximumMarks
        })
      });

      setSuccess("Marks recorded successfully!");

      setStudentId("");
      setSubject("");
      setMarks("");
      setMaxMarks("100");

      await loadMarks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const courses = [
    ...new Set(marksList.map((item) => item.course))
  ];

  const filteredMarks =
    course === "all"
      ? marksList
      : marksList.filter((item) => item.course === course);

  if (loading) {
    return <article className="panel">Loading marks...</article>;
  }

  return (
    <section className="marks-page">
      <h2>Marks & Results</h2>
      <p>Record student marks and view academic performance.</p>

      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}

      <article className="panel">
        <h3>Record Student Marks</h3>


<form onSubmit={handleSubmit} className="marks-form">
  <div className="marks-field">
    <label htmlFor="marks-student">Select Student</label>
    <select
      id="marks-student"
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

  <div className="marks-course-info">
    <strong>Course:</strong> {selectedStudent?.course || "Select a student"}
  </div>

  <div className="marks-field">
    <label htmlFor="marks-subject">Subject</label>
    <input
      id="marks-subject"
      type="text"
      value={subject}
      onChange={(e) => setSubject(e.target.value)}
      placeholder="e.g. DBMS"
      required
    />
  </div>

  <div className="marks-field">
    <label htmlFor="obtained-marks">Obtained Marks</label>
    <input
      id="obtained-marks"
      type="number"
      min="0"
      value={marks}
      onChange={(e) => setMarks(e.target.value)}
      required
    />
  </div>

  <div className="marks-field">
    <label htmlFor="maximum-marks">Maximum Marks</label>
    <input
      id="maximum-marks"
      type="number"
      min="1"
      value={maxMarks}
      onChange={(e) => setMaxMarks(e.target.value)}
      required
    />
  </div>

  <button type="submit" disabled={saving || !studentId}>
    {saving ? "Saving..." : "Submit Marks"}
  </button>
</form>

      </article>

      <div className="attendance-stats">
        <article className="panel">
          <h3>{filteredMarks.length}</h3>
          <p>Results recorded</p>
        </article>

        <article className="panel">
          <h3>
            {filteredMarks.filter(
              (item) =>
                (item.marks / item.maxMarks) * 100 >= 40
            ).length}
          </h3>
          <p>Students passing</p>
        </article>

        <article className="panel">
          <h3>
            {filteredMarks.filter(
              (item) =>
                (item.marks / item.maxMarks) * 100 < 40
            ).length}
          </h3>
          <p>Students failing</p>
        </article>
      </div>

      <article className="panel">
        <label htmlFor="marks-course">Filter by course</label>

        <select
          id="marks-course"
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
        <h3>Student Results</h3>

        {filteredMarks.length === 0 ? (
          <p>No marks records found.</p>
        ) : (
          <div className="attendance-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Course</th>
                  <th>Subject</th>
                  <th>Obtained</th>
                  <th>Maximum</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                </tr>
              </thead>

              <tbody>
                {filteredMarks.map((item) => {
                  const student = students.find(
                    (entry) =>
                      Number(entry.id) === Number(item.studentId)
                  );

                  const percentage =
                    (item.marks / item.maxMarks) * 100;

                  const grade = calculateGrade(percentage);

                  return (
                    <tr key={item._id}>
                      <td>{student?.name || "Unknown"}</td>
                      <td>{item.studentId}</td>
                      <td>{item.course}</td>
                      <td>{item.subject}</td>
                      <td>{item.marks}</td>
                      <td>{item.maxMarks}</td>
                      <td>{percentage.toFixed(2)}%</td>
                      <td>{grade}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
