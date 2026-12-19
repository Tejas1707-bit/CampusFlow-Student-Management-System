import { useEffect, useState } from "react";
import { request } from "../services/api";

export default function SettingsPanel({ user, onLogout }) {
  const [account, setAccount] = useState(null);
  const [username, setUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    request("/auth/account").then((data) => {
      setAccount(data.account);
      setUsername(data.account.username || "");
    }).catch((loadError) => setError(loadError.message)).finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await request("/auth/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, currentPassword, newPassword })
      });
      setSuccess(data.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <article className="panel">Loading account settings...</article>;

  return (
    <section className="settings-page">
      <h2>Settings</h2>
      <p>Manage account details and security.</p>
      {error && <div className="inline-error">{error}</div>}
      {success && <div className="attendance-success">{success}</div>}
      <article className="panel">
        <h3>Account information</h3>
        {account && <p>Role: <strong>{account.role}</strong></p>}
        <form className="settings-form" onSubmit={handleSubmit}>
          <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
          <label>Current password<input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
          <label>New password<input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
          <button className="button button-dark" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
        </form>
      </article>
      <article className="panel settings-session"><h3>Session</h3><p>Signed in as {user?.username}.</p><button className="button button-soft" onClick={onLogout}>Sign out</button></article>
    </section>
  );
}
