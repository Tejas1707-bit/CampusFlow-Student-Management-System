import { useEffect, useMemo, useState } from "react";
import { request } from "../services/api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const EMPTY_FORM = {
  course: "",
  subject: "",
  teacher: "",
  day: "Monday",
  startTime: "",
  endTime: "",
  room: "",
  academicSession: ""
};

function teacherId(entry) {
  return typeof entry.teacher === "object" ? entry.teacher?._id : entry.teacher;
}

function teacherName(entry) {
  return typeof entry.teacher === "object" ? entry.teacher?.username || "Unknown teacher" : "Unknown teacher";
}

export default function TimetablePanel({ role }) {
  const [entries, setEntries] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [courseFilter, setCourseFilter] = useState("all");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [dayFilter, setDayFilter] = useState("all");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const data = await request("/timetable");
      setEntries(data.timetable || []);
      if (role === "admin") {
        const teacherData = await request("/auth/teachers");
        setTeachers(teacherData.teachers || []);
      }
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [role]);

  const courses = useMemo(() => [...new Set(entries.map((entry) => entry.course).filter(Boolean))].sort(), [entries]);
  const visible = entries.filter((entry) =>
    (courseFilter === "all" || entry.course === courseFilter) &&
    (dayFilter === "all" || entry.day === dayFilter) &&
    (teacherFilter === "all" || String(teacherId(entry)) === teacherFilter)
  );

  function startEdit(entry) {
    setEditing(entry);
    setForm({
      course: entry.course || "",
      subject: entry.subject || "",
      teacher: String(teacherId(entry) || ""),
      day: entry.day || "Monday",
      startTime: entry.startTime || "",
      endTime: entry.endTime || "",
      room: entry.room || "",
      academicSession: entry.academicSession || ""
    });
    setSuccess("");
  }

  function resetForm() {
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await request(editing ? `/timetable/${editing._id}` : "/timetable", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      setSuccess(data.message);
      resetForm();
      await loadData();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry) {
    if (!window.confirm(`Delete ${entry.subject} scheduled for ${entry.day}?`)) return;
    setError("");
    try {
      await request(`/timetable/${entry._id}`, { method: "DELETE" });
      setSuccess("Timetable entry deleted.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  if (loading) return (
    <section className="timetable-page">
      <div className="dashboard-skeleton hero-skeleton" />
      <article className="panel timetable-loading"><span className="spinner" /> Loading timetable...</article>
    </section>
  );

  return (
    <section className="timetable-page">
      <h2>Weekly Timetable</h2>
      <p>{role === "admin" ? "Create and manage campus schedules." : "View your authorised scheduled classes."}</p>

      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}

      {role === "admin" && (
        <article className="panel timetable-form-panel">
          <h3>{editing ? "Edit timetable entry" : "Add timetable entry"}</h3>
          <form className="timetable-form" onSubmit={handleSubmit}>
            <label>Course<input value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} required /></label>
            <label>Subject<input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required /></label>
            <label>Teacher<select value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })} required>
              <option value="">Select teacher</option>
              {teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.username}</option>)}
            </select></label>
            <label>Day<select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
              {DAYS.map((day) => <option key={day}>{day}</option>)}
            </select></label>
            <label>Start time<input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required /></label>
            <label>End time<input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required /></label>
            <label>Classroom<input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} required /></label>
            <label>Academic session<input value={form.academicSession} onChange={(e) => setForm({ ...form, academicSession: e.target.value })} /></label>
            <div className="timetable-form-actions">
              <button className="button button-dark" type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Add entry"}</button>
              {editing && <button className="button button-soft" type="button" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        </article>
      )}

      <article className="panel timetable-list-panel">
        <div className="timetable-filters">
          <label>Course<select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}><option value="all">All courses</option>{courses.map((course) => <option key={course}>{course}</option>)}</select></label>
          <label>Day<select value={dayFilter} onChange={(e) => setDayFilter(e.target.value)}><option value="all">All days</option>{DAYS.map((day) => <option key={day}>{day}</option>)}</select></label>
          {role === "admin" && <label>Teacher<select value={teacherFilter} onChange={(e) => setTeacherFilter(e.target.value)}><option value="all">All teachers</option>{teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.username}</option>)}</select></label>}
        </div>

        {visible.length === 0 ? (
          <div className="professional-empty-state timetable-empty">
            <span className="empty-state-icon">▦</span>
            <strong>No timetable entries found</strong>
            <span>{role === "admin" ? "Add a schedule entry or try another filter." : "There are no scheduled classes for the current view."}</span>
          </div>
        ) : (
          <div className="timetable-grid">
            {DAYS.map((day) => {
              const dayEntries = visible.filter((entry) => entry.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
              if (!dayEntries.length) return null;
              return (
                <section className="timetable-day" key={day}>
                  <h3>{day}</h3>
                  {dayEntries.map((entry) => (
                    <article className="timetable-entry" key={entry._id}>
                      <div className="timetable-time">{entry.startTime}–{entry.endTime}</div>
                      <div className="timetable-entry-main"><strong>{entry.subject}</strong><span>{entry.course} · {entry.room}</span><small>{teacherName(entry)}</small></div>
                      {role === "admin" && <div className="timetable-actions"><button onClick={() => startEdit(entry)}>Edit</button><button className="delete-action" onClick={() => handleDelete(entry)}>Delete</button></div>}
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        )}
      </article>
    </section>
  );
}
