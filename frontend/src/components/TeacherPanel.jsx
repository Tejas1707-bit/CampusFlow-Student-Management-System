import { useEffect, useState } from "react";
import { request } from "../services/api";

const EMPTY = { username: "", password: "", name: "", email: "", courses: "", subjects: "" };

export default function TeacherPanel() {
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await request("/auth/teachers");
      setTeachers(data.teachers || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function startEdit(teacher) {
    setEditing(teacher);
    setForm({
      username: teacher.username || "",
      password: "",
      name: teacher.name || "",
      email: teacher.email || "",
      courses: (teacher.courses || []).join(", "),
      subjects: (teacher.subjects || []).join(", ")
    });
  }

  function reset() {
    setEditing(null);
    setForm(EMPTY);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        username: form.username.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        courses: form.courses.split(",").map((v) => v.trim()).filter(Boolean),
        subjects: form.subjects.split(",").map((v) => v.trim()).filter(Boolean)
      };
      if (editing) {
        await request(`/auth/teachers/${editing._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        setSuccess("Teacher updated.");
      } else {
        await request("/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, password: form.password, role: "teacher" })
        });
        setSuccess("Teacher account created.");
      }
      reset();
      await load();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(teacher) {
    if (!window.confirm(`Delete teacher ${teacher.username}?`)) return;
    try {
      await request(`/auth/teachers/${teacher._id}`, { method: "DELETE" });
      setSuccess("Teacher deleted.");
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  const visible = teachers.filter((teacher) =>
    [teacher.username, teacher.name, teacher.email, ...(teacher.courses || [])]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <section className="teacher-page">
      <h2>Teacher Management</h2>
      <p>Add, edit, search and assign teacher courses and subjects.</p>
      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}
      <article className="panel">
        <h3>{editing ? "Edit teacher" : "Add teacher"}</h3>
        <form className="teacher-form" onSubmit={handleSubmit}>
          <label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></label>
          {!editing && <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>}
          <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>Courses (comma separated)<input value={form.courses} onChange={(e) => setForm({ ...form, courses: e.target.value })} /></label>
          <label>Subjects (comma separated)<input value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} /></label>
          <div className="teacher-actions"><button className="button button-dark" disabled={saving}>{saving ? "Saving..." : editing ? "Save teacher" : "Add teacher"}</button>{editing && <button type="button" className="button button-soft" onClick={reset}>Cancel</button>}</div>
        </form>
      </article>
      <article className="panel">
        <div className="teacher-directory-head"><h3>Teacher directory</h3><input aria-label="Search teachers" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teachers..." /></div>
        {loading ? <p>Loading teachers...</p> : visible.length === 0 ? <p>No teachers found.</p> :
          <div className="attendance-table-wrapper"><table><thead><tr><th>Username</th><th>Name</th><th>Email</th><th>Courses</th><th>Subjects</th><th>Actions</th></tr></thead><tbody>
            {visible.map((teacher) => <tr key={teacher._id}><td>{teacher.username}</td><td>{teacher.name || "-"}</td><td>{teacher.email || "-"}</td><td>{(teacher.courses || []).join(", ") || "-"}</td><td>{(teacher.subjects || []).join(", ") || "-"}</td><td><button onClick={() => startEdit(teacher)}>Edit</button>{" "}<button onClick={() => handleDelete(teacher)}>Delete</button></td></tr>)}
          </tbody></table></div>}
      </article>
    </section>
  );
}
