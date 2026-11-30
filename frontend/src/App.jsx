import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  const text = await response.text();
  let data = {};

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    throw new Error(data.message || data.error || "Something went wrong. Please try again.");
  }

  return data;
}

function Icon({ name, size = 18 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
    trend: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    chevron: <><path d="m9 18 6-6-6-6" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("campusflow-token") || "");
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("campusflow-token")));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [activeView, setActiveView] = useState("Overview");
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("All courses");
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isStudentOpen, setIsStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState({ name: "", age: "", course: "" });

  useEffect(() => {
    if (!token) return undefined;

    let active = true;

    request("/students", { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (active) setStudents(Array.isArray(data) ? data : []);
      })
      .catch((fetchError) => {
        if (active) {
          setError(fetchError.message);
          setToast(fetchError.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const courses = useMemo(
    () => [...new Set(students.map((student) => student.course).filter(Boolean))].sort(),
    [students],
  );

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesSearch = !query
        || [student.name, student.course, String(student.id)].some((value) =>
          String(value || "").toLowerCase().includes(query));
      const matchesCourse = selectedCourse === "All courses" || student.course === selectedCourse;
      return matchesSearch && matchesCourse;
    });
  }, [students, search, selectedCourse]);

  const averageAge = students.length
    ? Math.round(students.reduce((total, student) => total + Number(student.age || 0), 0) / students.length)
    : 0;
  const courseCounts = courses
    .map((course) => {
      const enrolledStudents = students.filter((student) => student.course === course);
      return {
        name: course,
        count: enrolledStudents.length,
        averageAge: Math.round(enrolledStudents.reduce((total, student) => total + Number(student.age || 0), 0) / enrolledStudents.length),
      };
    })
    .sort((a, b) => b.count - a.count);
  const visibleCourses = courseCounts.filter((course) => {
    const matchesSearch = course.name.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch && (selectedCourse === "All courses" || course.name === selectedCourse);
  });
  const maxCourseCount = Math.max(1, ...courseCounts.map((course) => course.count));

  async function handleLogin(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const data = await request("/students/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!data.token) throw new Error("The server did not return an access token.");
      localStorage.setItem("campusflow-token", data.token);
      setLoading(true);
      setError("");
      setToken(data.token);
      setIsLoginOpen(false);
      setPassword("");
      setToast("Connected. Your student records are ready.");
    } catch (loginError) {
      setToast(loginError.message);
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("campusflow-token");
    setToken("");
    setStudents([]);
    setLoading(false);
    setToast("You have been signed out.");
  }

  function openCreateStudent() {
    if (!token) {
      setIsLoginOpen(true);
      return;
    }
    setEditingStudent(null);
    setForm({ name: "", age: "", course: "" });
    setIsStudentOpen(true);
  }

  function openEditStudent(student) {
    setEditingStudent(student);
    setForm({
      name: student.name || "",
      age: String(student.age ?? ""),
      course: student.course || "",
    });
    setIsStudentOpen(true);
  }

  async function handleStudentSubmit(event) {
    event.preventDefault();
    if (!form.name.trim() || !form.course.trim() || !form.age || Number(form.age) < 1) {
      setToast("Add a name, course, and valid age to continue.");
      return;
    }

    setSaving(true);
    const isEditing = Boolean(editingStudent);
    const path = isEditing ? `/students/${editingStudent.id}` : "/students";
    try {
      const data = await request(path, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          age: Number(form.age),
          course: form.course.trim(),
        }),
      });

      if (isEditing) {
        const updatedStudent = data.student || { ...editingStudent, ...form, age: Number(form.age) };
        setStudents((current) => current.map((student) =>
          String(student.id) === String(editingStudent.id) ? updatedStudent : student));
        setToast("Student details updated.");
      } else {
        if (!data.student) throw new Error("The server did not return the saved student.");
        setStudents((current) => [...current, data.student]);
        setToast("New student added to your roster.");
      }

      setIsStudentOpen(false);
      setForm({ name: "", age: "", course: "" });
    } catch (saveError) {
      setToast(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteStudent(student) {
    if (!window.confirm(`Remove ${student.name} from your student roster?`)) return;
    try {
      await request(`/students/${student.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setStudents((current) => current.filter((entry) => String(entry.id) !== String(student.id)));
      setToast(`${student.name} was removed from the roster.`);
    } catch (deleteError) {
      setToast(deleteError.message);
    }
  }

  const pageTitle = activeView === "Courses" ? "Courses" : activeView === "Students" ? "Students" : "Overview";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActiveView("Overview"); }}>
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-name">campus<span>flow</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><strong>Northstar Academy</strong><small>School workspace</small></span>
          <span className="workspace-chevron"><Icon name="chevron" size={15} /></span>
        </div>

        <div className="nav-label">MENU</div>
        <nav className="side-nav" aria-label="Main navigation">
          {[
            { label: "Overview", icon: "grid" },
            { label: "Students", icon: "users" },
            { label: "Courses", icon: "book" },
          ].map((item) => (
            <button
              className={`nav-item ${activeView === item.label ? "active" : ""}`}
              key={item.label}
              onClick={() => {
                setActiveView(item.label);
                setSelectedCourse("All courses");
              }}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.label === "Students" && <span className="nav-count">{students.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className={`connection-card ${token ? "connected" : ""}`}>
            <span className="connection-indicator" />
            <div>
              <strong>{token ? "Backend connected" : "Your workspace"}</strong>
              <small>{token ? `${students.length} student records synced` : "Connect to see your records"}</small>
            </div>
            {!token && <button className="connection-link" onClick={() => setIsLoginOpen(true)}>Connect</button>}
          </div>
          {token ? (
            <button className="profile-button" onClick={handleLogout}>
              <span className="profile-avatar">A</span>
              <span className="profile-copy"><strong>Administrator</strong><small>School admin</small></span>
              <Icon name="logout" size={17} />
            </button>
          ) : (
            <div className="profile-button profile-muted">
              <span className="profile-avatar">?</span>
              <span className="profile-copy"><strong>Not signed in</strong><small>Administrator access</small></span>
            </div>
          )}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{pageTitle}</strong></div>
          <div className="topbar-actions">
            <span className="today-label"><Icon name="clock" size={15} /> Your school, at a glance</span>
            {token ? (
              <button className="button button-primary top-add" onClick={openCreateStudent}><Icon name="plus" size={17} /> Add student</button>
            ) : (
              <button className="button button-outline" onClick={() => setIsLoginOpen(true)}>Connect backend <Icon name="arrow" size={16} /></button>
            )}
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" /> STUDENT MANAGEMENT, MADE HUMAN</div>
              <h1>{activeView === "Overview" ? <>A little more <em>insight.</em></> : pageTitle}</h1>
              <p className="page-subtitle">
                {activeView === "Overview"
                  ? "Everything happening across your campus, all in one place."
                  : activeView === "Courses"
                    ? "See how your students are spread across courses."
                    : "Meet your students. Keep every detail in reach."}
              </p>
            </div>
            <div className="welcome-illustration" aria-hidden="true">
              <span className="orbit orbit-one" /><span className="orbit orbit-two" />
              <span className="illustration-sun" /><span className="illustration-person person-one" />
              <span className="illustration-person person-two" /><span className="illustration-book" />
              <span className="illustration-star star-one">✳</span><span className="illustration-star star-two">✦</span>
            </div>
          </section>

          {!token && (
            <section className="connect-banner">
              <span className="connect-banner-icon"><Icon name="users" size={20} /></span>
              <div className="connect-banner-copy">
                <strong>Your campus is ready when you are.</strong>
                <p>Connect your backend to securely load and manage your real student records.</p>
              </div>
              <button className="button button-dark" onClick={() => setIsLoginOpen(true)}>Connect your backend <Icon name="arrow" size={16} /></button>
            </section>
          )}

          <section className="stats-grid" aria-label="Student statistics">
            <article className="stat-card stat-card-lime">
              <div className="stat-top"><span>Total students</span><span className="stat-icon"><Icon name="users" size={17} /></span></div>
              <div className="stat-value">{token && !loading ? students.length : "—"}</div>
              <div className="stat-foot"><span className="stat-foot-icon"><Icon name="trend" size={14} /></span>{token ? "Students in your roster" : "Connect to view enrollment"}</div>
              <div className="stat-decoration stat-decoration-bars"><i /><i /><i /><i /><i /><i /><i /></div>
            </article>
            <article className="stat-card stat-card-white">
              <div className="stat-top"><span>Active courses</span><span className="stat-icon stat-icon-lilac"><Icon name="book" size={17} /></span></div>
              <div className="stat-value">{token && !loading ? courses.length : "—"}</div>
              <div className="stat-foot"><span className="stat-foot-dot" />{token ? "Courses represented" : "Your learning, organized"}</div>
              <div className="stat-decoration stat-decoration-ring" />
            </article>
            <article className="stat-card stat-card-peach">
              <div className="stat-top"><span>Average student age</span><span className="stat-icon stat-icon-peach"><Icon name="trend" size={17} /></span></div>
              <div className="stat-value">{token && !loading && students.length ? <>{averageAge}<small> yrs</small></> : "—"}</div>
              <div className="stat-foot"><span className="stat-foot-dot stat-foot-dot-orange" />{token ? "Across your student body" : "A quick campus snapshot"}</div>
              <div className="stat-decoration stat-decoration-spark"><svg viewBox="0 0 112 44" fill="none"><path d="M2 36 24 25l19 8 19-21 19 15 27-23" /><path d="M2 36 24 25l19 8 19-21 19 15 27-23v39H2z" /></svg></div>
            </article>
          </section>

          <section className="insights-grid">
            <article className="panel roster-panel">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">YOUR CAMPUS</div>
                  <h2>{activeView === "Courses" ? "Course directory" : "Student roster"} <span className="heading-count">{token ? (activeView === "Courses" ? visibleCourses.length : filteredStudents.length) : "—"}</span></h2>
                </div>
                {token && <button className="button button-soft" onClick={openCreateStudent}><Icon name="plus" size={16} /> Add student</button>}
              </div>

              <div className="table-controls">
                <label className="search-field">
                  <Icon name="search" size={17} />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={activeView === "Courses" ? "Search courses..." : "Search students..."} aria-label={activeView === "Courses" ? "Search courses" : "Search students"} />
                  {search && <button className="clear-search" onClick={() => setSearch("")} aria-label="Clear search"><Icon name="close" size={14} /></button>}
                </label>
                <label className="filter-field">
                  <span className="sr-only">Filter by course</span>
                  <select value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)}>
                    <option>All courses</option>
                    {courses.map((course) => <option key={course}>{course}</option>)}
                  </select>
                  <Icon name="chevron" size={15} />
                </label>
              </div>

              <div className="student-table-wrap">
                <table className="student-table">
                  <thead><tr>{activeView === "Courses" ? <><th>COURSE</th><th>ENROLLED</th><th>AVG. AGE</th><th className="actions-heading">ACTION</th></> : <><th>STUDENT</th><th>COURSE</th><th>AGE</th><th className="actions-heading">ACTIONS</th></>}</tr></thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="4"><div className="table-message"><span className="spinner" /> Loading your student roster...</div></td></tr>
                    ) : !token ? (
                      <tr><td colSpan="4"><div className="table-message empty-message"><span className="empty-icon"><Icon name="users" size={23} /></span><strong>Your roster starts here</strong><span>Connect your backend to bring your student records into view.</span><button className="text-button" onClick={() => setIsLoginOpen(true)}>Connect to get started <Icon name="arrow" size={15} /></button></div></td></tr>
                    ) : activeView === "Courses" && visibleCourses.length === 0 ? (
                      <tr><td colSpan="4"><div className="table-message empty-message"><span className="empty-icon"><Icon name="book" size={23} /></span><strong>{search || selectedCourse !== "All courses" ? "No courses found" : "No courses yet"}</strong><span>{search || selectedCourse !== "All courses" ? "Try another search or course filter." : "Add students with a course to build your course directory."}</span></div></td></tr>
                    ) : activeView === "Courses" ? visibleCourses.map((course, index) => (
                      <tr key={course.name}>
                        <td><div className="student-identity"><span className={`student-avatar avatar-${index % 5}`}><Icon name="book" size={14} /></span><span><strong>{course.name}</strong><small>Course · {course.count} {course.count === 1 ? "student" : "students"}</small></span></div></td>
                        <td className="age-cell">{course.count} <span>enrolled</span></td>
                        <td className="age-cell">{course.averageAge} <span>years</span></td>
                        <td><div className="row-actions"><button onClick={() => { setSelectedCourse(course.name); setActiveView("Students"); }}>View students</button></div></td>
                      </tr>
                    )) : filteredStudents.length === 0 ? (
                      <tr><td colSpan="4"><div className="table-message empty-message"><span className="empty-icon"><Icon name={search || selectedCourse !== "All courses" ? "search" : "users"} size={23} /></span><strong>{search || selectedCourse !== "All courses" ? "No students found" : "A fresh start"}</strong><span>{search || selectedCourse !== "All courses" ? "Try another name or course filter." : "Add your first student to start building your roster."}</span>{!search && selectedCourse === "All courses" && <button className="text-button" onClick={openCreateStudent}>Add your first student <Icon name="arrow" size={15} /></button>}</div></td></tr>
                    ) : (activeView === "Overview" ? filteredStudents.slice(0, 6) : filteredStudents).map((student, index) => (
                      <tr key={student.id}>
                        <td><div className="student-identity"><span className={`student-avatar avatar-${index % 5}`}>{initials(student.name)}</span><span><strong>{student.name}</strong><small>Student · #{student.id}</small></span></div></td>
                        <td><span className={`course-pill course-${index % 4}`}><span />{student.course}</span></td>
                        <td className="age-cell">{student.age} <span>years</span></td>
                        <td><div className="row-actions"><button onClick={() => openEditStudent(student)} aria-label={`Edit ${student.name}`}>Edit</button><button className="delete-action" onClick={() => handleDeleteStudent(student)} aria-label={`Delete ${student.name}`}>Remove</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {token && activeView === "Overview" && filteredStudents.length > 6 && <div className="table-footer"><span>Showing 6 of {filteredStudents.length} students</span><button onClick={() => setActiveView("Students")}>View student directory <Icon name="arrow" size={14} /></button></div>}
              {error && <div className="inline-error">{error} <button onClick={() => setIsLoginOpen(true)}>Reconnect</button></div>}
            </article>

            <article className="panel courses-panel">
              <div className="panel-heading">
                <div><div className="section-kicker">THE BIG PICTURE</div><h2>Course mix <span className="heading-sparkle">✳</span></h2></div>
                <span className="chart-period">This term</span>
              </div>
              <div className="course-chart">
                <div className="chart-total"><strong>{token && !loading ? students.length : "—"}</strong><span>students enrolled</span></div>
                <div className="chart-graphic" aria-hidden="true">
                  <div className="donut-chart" style={{ "--chart-progress": `${students.length ? 74 : 0}%` }}><div className="donut-center"><span>{token && !loading ? courses.length : "—"}</span><small>courses</small></div></div>
                  <span className="chart-spark">✳</span>
                </div>
              </div>
              <div className="course-legend">
                {courseCounts.length ? courseCounts.slice(0, 4).map((course, index) => (
                  <button className="legend-row" key={course.name} onClick={() => { setSelectedCourse(course.name); setActiveView("Courses"); }}>
                    <span className={`legend-dot legend-${index % 4}`} /><span className="legend-name">{course.name}</span><span className="legend-track"><i style={{ width: `${(course.count / maxCourseCount) * 100}%` }} /></span><strong>{course.count}</strong>
                  </button>
                )) : (
                  <div className="chart-empty">{token ? "Add students to see your course mix." : "Your course insights will appear here after connecting."}</div>
                )}
              </div>
              <button className="panel-link" onClick={() => { setActiveView("Courses"); setSelectedCourse("All courses"); }}>Explore courses <Icon name="arrow" size={15} /></button>
            </article>
          </section>

          <footer className="page-footer"><span>Made for the people who make learning happen.</span><span><i /> All caught up? Keep it that way.</span></footer>
        </div>
      </main>

      {isLoginOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsLoginOpen(false); }}>
          <section className="modal-card login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
            <button className="modal-close" onClick={() => setIsLoginOpen(false)} aria-label="Close"><Icon name="close" /></button>
            <span className="modal-icon"><Icon name="users" size={21} /></span>
            <div className="section-kicker">WELCOME TO CAMPUSFLOW</div>
            <h2 id="login-title">Connect your campus.</h2>
            <p className="modal-description">Sign in with your backend administrator account to securely load your student records.</p>
            <form className="modal-form" onSubmit={handleLogin}>
              <label>Username<input autoFocus autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Your admin username" required /></label>
              <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your admin password" required /></label>
              <button className="button button-dark modal-submit" disabled={saving}>{saving ? <><span className="spinner spinner-light" /> Connecting...</> : <>Connect securely <Icon name="arrow" size={16} /></>}</button>
            </form>
            <div className="secure-note"><Icon name="check" size={14} /> Your credentials are sent directly to your backend.</div>
          </section>
        </div>
      )}

      {isStudentOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsStudentOpen(false); }}>
          <section className="modal-card student-modal" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
            <button className="modal-close" onClick={() => setIsStudentOpen(false)} aria-label="Close"><Icon name="close" /></button>
            <span className="modal-icon modal-icon-lime"><Icon name={editingStudent ? "users" : "plus"} size={21} /></span>
            <div className="section-kicker">{editingStudent ? "KEEP THINGS UP TO DATE" : "GROW YOUR COMMUNITY"}</div>
            <h2 id="student-modal-title">{editingStudent ? "Edit student details" : "Add a student."}</h2>
            <p className="modal-description">{editingStudent ? "Make a quick update to this student's profile." : "A new face, a new story. Add them to your roster."}</p>
            <form className="modal-form" onSubmit={handleStudentSubmit}>
              <label>Student name<input autoFocus value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Maya Chen" required /></label>
              <div className="form-row">
                <label>Age<input type="number" min="1" value={form.age} onChange={(event) => setForm((current) => ({ ...current, age: event.target.value }))} placeholder="e.g. 18" required /></label>
                <label>Course<input value={form.course} onChange={(event) => setForm((current) => ({ ...current, course: event.target.value }))} placeholder="e.g. Biology" required /></label>
              </div>
              <button className="button button-dark modal-submit" disabled={saving}>{saving ? <><span className="spinner spinner-light" /> Saving...</> : <>{editingStudent ? "Save changes" : "Add to roster"} <Icon name="arrow" size={16} /></>}</button>
            </form>
          </section>
        </div>
      )}

      {toast && <div className="toast-message" role="status"><span className="toast-mark"><Icon name="check" size={15} /></span>{toast}<button onClick={() => setToast("")} aria-label="Dismiss notification"><Icon name="close" size={15} /></button></div>}
    </div>
  );
}

export default App;
