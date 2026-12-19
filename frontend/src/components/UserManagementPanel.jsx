import { useEffect, useState } from "react";
import { request } from "../services/api";

const EMPTY = { username: "", password: "", role: "teacher", name: "", studentId: "" };

export default function UserManagementPanel() {
  const [accounts, setAccounts] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [accountData, studentData] = await Promise.all([
        request("/auth/accounts"),
        request("/students")
      ]);
      setAccounts(accountData.accounts || []);
      setStudents(Array.isArray(studentData) ? studentData : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        username: form.username.trim(),
        password: form.password,
        role: form.role,
        name: form.name.trim()
      };
      if (form.role === "student") payload.studentId = Number(form.studentId);
      await request("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      setSuccess(`${form.role === "teacher" ? "Teacher" : "Student"} account created.`);
      setForm(EMPTY);
      await load();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function setActive(account, active) {
    setError("");
    try {
      await request(`/auth/accounts/${account._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active })
      });
      await load();
    } catch (statusError) {
      setError(statusError.message);
    }
  }

  const availableStudents = students.filter((student) =>
    !accounts.some((account) => account.role === "student" && Number(account.studentId) === Number(student.id))
  );

  return (
    <section className="teacher-page">
      <h2>User Management</h2>
      <p>Create and manage teacher and student login accounts.</p>
      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}
      <article className="panel">
        <h3>Create account</h3>
        <form className="teacher-form" onSubmit={handleSubmit}>
          <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value, studentId: "" })}>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
          </select></label>
          <label>Username<input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required /></label>
          <label>Password<input type="password" minLength="6" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
          <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          {form.role === "student" && (
            <label>Student record<select value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} required>
              <option value="">Select student record</option>
              {availableStudents.map((student) => <option key={student.id} value={student.id}>{student.name} (student ID {student.id})</option>)}
            </select></label>
          )}
          <div className="teacher-actions"><button className="button button-dark" disabled={saving}>{saving ? "Creating..." : "Create account"}</button></div>
        </form>
      </article>
      <article className="panel">
        <h3>Accounts</h3>
        {loading ? <p>Loading accounts...</p> : (
          <div className="attendance-table-wrapper">
            <table><thead><tr><th>Username</th><th>Role</th><th>Student ID</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {accounts.map((account) => (
                <tr key={account._id}>
                  <td>{account.username}</td><td>{account.role}</td><td>{account.studentId ?? "-"}</td>
                  <td>{account.active === false ? "Inactive" : "Active"}</td>
                  <td><button onClick={() => setActive(account, account.active === false)}>{account.active === false ? "Activate" : "Deactivate"}</button></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        )}
      </article>
    </section>
  );
}
