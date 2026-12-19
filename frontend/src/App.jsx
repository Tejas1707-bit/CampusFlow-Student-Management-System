import { useEffect, useMemo, useState } from "react";
import "./App.css";
import { request } from "./services/api";
import AttendancePanel from "./components/AttendancePanel";
import MarksPanel from "./components/MarksPanel";
import TimetablePanel from "./components/TimetablePanel";
import TeacherPanel from "./components/TeacherPanel";
import ReportsPanel from "./components/ReportsPanel";
import StudentDashboardPanel from "./components/StudentDashboardPanel";
import SettingsPanel from "./components/SettingsPanel";
import UserManagementPanel from "./components/UserManagementPanel";
import RegistrationRequestsPanel from "./components/RegistrationRequestsPanel";

const VALID_ROLES = ["admin", "teacher", "student"];

const ROLE_NAV = {
  admin: [
    { id: "overview", label: "Overview", icon: "grid" },
    { id: "students", label: "Students", icon: "users" },
    { id: "teachers", label: "Teachers", icon: "users" },
    { id: "accounts", label: "User Accounts", icon: "users" },
    { id: "registration-requests", label: "Registration Requests", icon: "users" },
    { id: "courses", label: "Courses", icon: "book" },
    { id: "attendance", label: "Attendance", icon: "clock" },
    { id: "marks", label: "Marks & Results", icon: "book" },
    { id: "timetable", label: "Timetable", icon: "clock" },
    { id: "reports", label: "Reports", icon: "trend" },
    { id: "settings", label: "Settings", icon: "settings" },
  ],
  teacher: [
    { id: "overview", label: "Overview", icon: "grid" },
    { id: "students", label: "My Students", icon: "users" },
    { id: "attendance", label: "Attendance", icon: "clock" },
    { id: "marks", label: "Marks & Results", icon: "book" },
    { id: "timetable", label: "Timetable", icon: "clock" },
    { id: "profile", label: "Profile", icon: "users" },
  ],
  student: [
    { id: "overview", label: "My Dashboard", icon: "grid" },
    { id: "attendance", label: "My Attendance", icon: "clock" },
    { id: "results", label: "My Results", icon: "book" },
    { id: "timetable", label: "Timetable", icon: "clock" },
    { id: "profile", label: "My Profile", icon: "users" },
  ],
};

const DEFAULT_ROUTE = {
  admin: "overview",
  teacher: "overview",
  student: "overview",
};

const API_CONTRACTS = {
  attendance: {
    title: "Attendance API",
    endpoint: "GET /attendance?course=&date=&studentId=",
    writeEndpoint: "POST /attendance",
    request: {
      studentId: "student id",
      course: "course name",
      date: "YYYY-MM-DD",
      status: "present | absent",
    },
    response: {
      attendance: {
        id: "record id",
        studentId: "student id",
        course: "course name",
        date: "YYYY-MM-DD",
        status: "present | absent",
      },
    },
  },
  marks: {
    title: "Marks & Results API",
    endpoint: "GET /marks?course=&studentId=",
    writeEndpoint: "POST /marks",
    request: {
      studentId: "student id",
      course: "course name",
      subject: "subject name",
      marks: "numeric marks",
      maxMarks: "numeric maximum",
    },
    response: {
      result: {
        id: "record id",
        studentId: "student id",
        subject: "subject name",
        marks: "numeric marks",
        maxMarks: "numeric maximum",
        grade: "calculated grade",
      },
    },
  },
  timetable: {
    title: "Timetable API",
    endpoint: "GET /timetable?role=&userId=&date=",
    writeEndpoint: "POST /timetable",
    request: {
      course: "course name",
      subject: "subject name",
      teacherId: "teacher user id",
      classroom: "room name",
      day: "Monday",
      startTime: "HH:MM",
      endTime: "HH:MM",
    },
    response: {
      timetable: [
        {
          id: "entry id",
          subject: "subject name",
          teacher: "teacher name",
          classroom: "room name",
          day: "Monday",
          startTime: "HH:MM",
          endTime: "HH:MM",
        },
      ],
    },
  },
  reports: {
    title: "Reports API",
    endpoint: "GET /reports?type=attendance|results&format=json|pdf|xlsx",
    writeEndpoint: "POST /reports/export",
    request: {
      type: "attendance | results",
      course: "course name",
      fromDate: "YYYY-MM-DD",
      toDate: "YYYY-MM-DD",
      format: "pdf | xlsx",
    },
    response: {
      reportUrl: "download URL",
      generatedAt: "ISO timestamp",
    },
  },
  teachers: {
    title: "Teacher Directory API",
    endpoint: "GET /teachers",
    writeEndpoint: "POST /teachers",
    request: {
      username: "unique username",
      password: "password",
      role: "teacher",
    },
    response: {
      teacher: {
        id: "user id",
        username: "username",
        role: "teacher",
      },
    },
  },
};

function readStoredUser() {
  const saved = localStorage.getItem("CampusFlow-user");
  if (!saved) return null;

  try {
    const parsed = JSON.parse(saved);
    if (!parsed?.username || !VALID_ROLES.includes(parsed?.role)) {
      localStorage.removeItem("CampusFlow-user");
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem("CampusFlow-user");
    return null;
  }
}

function parseLocation() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  const raw = hash || window.location.pathname.replace(/^\/+|\/+$/g, "");
  const [role, page] = raw.split("/");
  return { role, page };
}

function setLocation(role, page) {
  const hash = `#/${role}/${page}`;
  if (window.location.hash !== hash) {
    window.history.replaceState(null, "", hash);
  }
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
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
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    eyeOff: <><path d="M10.7 5.2A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a16.8 16.8 0 0 1-2.1 3.1M6.6 6.6C3.8 8.5 2.5 12 2.5 12s3.5 7 9.5 7a9.2 9.2 0 0 0 3-.5M3 3l18 18" /><path d="M9.9 9.8a3 3 0 0 0 4.3 4.3" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.38 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.38H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .38-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 .6 1 1.7 1.7 0 0 0 1.1.38H21v4h-.09A1.7 1.7 0 0 0 19.4 15Z" /></>,
  };

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function Sidebar({ role, activeRoute, onNavigate, user, onLogout }) {
  const items = ROLE_NAV[role] || [];
  return (
    <aside className="sidebar">
      <a className="brand" href="#/" onClick={(event) => { event.preventDefault(); onNavigate("overview"); }}>
        <span className="brand-mark"><span /><span /><span /><span /></span>
        <span className="brand-name">campus<span>flow</span></span>
      </a>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace-switcher">
        <span className="workspace-avatar">{initials(user?.username)}</span>
        <span className="workspace-copy"><strong>CampusFlow</strong><small>{role} workspace</small></span>
      </div>
      <div className="nav-label">MENU</div>
      <nav className="side-nav" aria-label="Main navigation">
        {items.map((item) => (
          <button key={item.id} className={`nav-item ${activeRoute === item.id ? "active" : ""}`} onClick={() => onNavigate(item.id)} title={item.label}>
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="connection-card connected">
          <span className="connection-indicator" />
          <div><strong>Backend connected</strong><small>Authenticated session</small></div>
        </div>
        <button className="profile-button" onClick={onLogout}>
          <span className="profile-avatar">{initials(user?.username)}</span>
          <span className="profile-copy"><strong>{user?.username}</strong><small>{role}</small></span>
          <Icon name="logout" size={17} />
        </button>
      </div>
    </aside>
  );
}

function Topbar({ title, role, canAdd, onAdd }) {
  return (
    <header className="topbar">
      <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{title}</strong></div>
      <div className="topbar-actions">
        <span className="today-label"><Icon name="clock" size={15} /> {role} workspace</span>
        {canAdd && <button className="button button-primary top-add" onClick={onAdd}><Icon name="plus" size={17} /> Add student</button>}
      </div>
    </header>
  );
}

function PageHeading({ kicker, title, description, action }) {
  return (
    <section className="role-hero">
      <div>
        <div className="eyebrow"><span className="eyebrow-dot" /> {kicker}</div>
        <h1>{title}</h1>
        <p className="page-subtitle">{description}</p>
      </div>
      {action}
    </section>
  );
}

function StatCard({ label, value, detail, tone = "lime", icon = "users" }) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon name={icon} size={17} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot"><span className="stat-foot-dot" />{detail}</div>
    </article>
  );
}


function StudentDirectory({ students, loading, search, setSearch, selectedCourse, setSelectedCourse, courses, onEdit, onDelete, onAdd, readOnly = false, limit }) {
  const query = search.trim().toLowerCase();
  const filtered = students.filter((student) => {
    const matchesSearch = !query || [student.name, student.course, String(student.id)].some((value) => String(value || "").toLowerCase().includes(query));
    const matchesCourse = selectedCourse === "All courses" || student.course === selectedCourse;
    return matchesSearch && matchesCourse;
  });
  const visible = limit ? filtered.slice(0, limit) : filtered;

  return (
    <article className="panel roster-panel">
      <div className="panel-heading">
        <div><div className="section-kicker">STUDENT RECORDS</div><h2>Student directory <span className="heading-count">{filtered.length}</span></h2></div>
        {!readOnly && <button className="button button-soft" onClick={onAdd}><Icon name="plus" size={16} /> Add student</button>}
      </div>
      <div className="table-controls">
        <label className="search-field"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students..." aria-label="Search students" /></label>
        <label className="filter-field"><span className="sr-only">Filter by course</span><select value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)}><option>All courses</option>{courses.map((course) => <option key={course}>{course}</option>)}</select></label>
      </div>
      <div className="student-table-wrap">
        <table className="student-table">
          <thead><tr><th>STUDENT</th><th>COURSE</th><th>AGE</th>{!readOnly && <th className="actions-heading">ACTIONS</th>}</tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={readOnly ? 3 : 4}><div className="table-message"><span className="spinner" /> Loading student records...</div></td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={readOnly ? 3 : 4}><div className="table-message empty-message"><strong>No student records found</strong><span>Try a different search or course filter.</span></div></td></tr>
            ) : visible.map((student, index) => (
              <tr key={student.id}>
                <td><div className="student-identity"><span className={`student-avatar avatar-${index % 5}`}>{initials(student.name)}</span><span><strong>{student.name}</strong><small>Student · #{student.id}</small></span></div></td>
                <td><span className="course-pill"><span />{student.course}</span></td>
                <td className="age-cell">{student.age} <span>years</span></td>
                {!readOnly && <td><div className="row-actions"><button onClick={() => onEdit(student)}>Edit</button><button className="delete-action" onClick={() => onDelete(student)}>Remove</button></div></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function CourseDirectory({ courses, students, search, setSearch, selectedCourse, setSelectedCourse }) {
  const visible = courses
    .map((course) => ({
      name: course,
      count: students.filter((student) => student.course === course).length,
    }))
    .filter((course) => course.name.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((course) => selectedCourse === "All courses" || course.name === selectedCourse);

  return (
    <article className="panel roster-panel">
      <div className="panel-heading"><div><div className="section-kicker">COURSE DIRECTORY</div><h2>Courses <span className="heading-count">{visible.length}</span></h2></div></div>
      <div className="table-controls"><label className="search-field"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses..." /></label><label className="filter-field"><select value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)}><option>All courses</option>{courses.map((course) => <option key={course}>{course}</option>)}</select></label></div>
      <div className="student-table-wrap"><table className="student-table"><thead><tr><th>COURSE</th><th>ENROLLED</th><th>STATUS</th></tr></thead><tbody>{visible.length ? visible.map((course) => <tr key={course.name}><td><strong>{course.name}</strong></td><td>{course.count} students</td><td><span className="status-chip">Derived from student records</span></td></tr>) : <tr><td colSpan="3"><div className="table-message empty-message"><strong>No courses found</strong></div></td></tr>}</tbody></table></div>
    </article>
  );
}

function ProfilePanel({ user, role }) {
  return (
    <section className="role-profile-page">
      <PageHeading kicker="ACCOUNT" title="My Profile" description="View the account details associated with your CampusFlow session." />
      <article className="panel role-profile-card">
        <div className="profile-hero role-profile-hero"><span className="profile-avatar large">{initials(user?.username)}</span><div><strong>{user?.username}</strong><span>{role} account</span></div></div>
        <dl className="profile-details role-profile-details">
          <div><dt>User ID</dt><dd>{user?.id || "Unavailable"}</dd></div>
          <div><dt>Username</dt><dd>{user?.username}</dd></div>
          <div><dt>Role</dt><dd>{role}</dd></div>
          <div><dt>Session</dt><dd>Authenticated</dd></div>
        </dl>
      </article>
    </section>
  );
}

function TeacherRegistration({ token, onToast }) {
  const [form, setForm] = useState({ username: "", password: "" });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const data = await request("/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, role: "teacher" }),
      });
      if (!data.user) throw new Error("The server did not return the registered teacher.");
      onToast(`Teacher account ${data.user.username} was registered.`);
      setForm({ username: "", password: "" });
    } catch (error) {
      onToast(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="panel registration-panel">
      <div className="section-kicker">CONNECTED API</div>
      <h2>Register a teacher account</h2>
      <p>The backend supports creating teacher accounts but does not expose a teacher directory.</p>
      <form className="compact-form" onSubmit={handleSubmit}>
        <label>Username<input value={form.username} onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))} required /></label>
        <label>Password<input type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} required /></label>
        <button className="button button-dark" disabled={saving}>{saving ? "Registering..." : "Register teacher"}</button>
      </form>
    </article>
  );
}

function AdminDashboard({ activeRoute, user, students, loading, error, search, setSearch, selectedCourse, setSelectedCourse, courses, onAdd, onEdit, onDelete, token, onToast, onLogout }) {
  const averageAge = students.length ? Math.round(students.reduce((total, student) => total + Number(student.age || 0), 0) / students.length) : 0;

  if (activeRoute === "students") {
    return <StudentDirectory students={students} loading={loading} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} courses={courses} onEdit={onEdit} onDelete={onDelete} onAdd={onAdd} />;
  }
  if (activeRoute === "courses") {
    return <CourseDirectory courses={courses} students={students} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} />;
  }
  if (activeRoute === "teachers") {
    return <TeacherPanel />;
  }
  if (activeRoute === "accounts") {
    return <UserManagementPanel />;
  }
  if (activeRoute === "registration-requests") {
    return <RegistrationRequestsPanel />;
  }
if (activeRoute === "attendance") {
  return <AttendancePanel />;
}

if (activeRoute === "marks") {
  return <MarksPanel />;
}

if (activeRoute === "timetable") {
  return <TimetablePanel role="admin" />;
}
if (activeRoute === "reports") {
  return <ReportsPanel />;
}
  if (activeRoute === "settings") {
    return <SettingsPanel user={user} onLogout={onLogout} />;
  }

  return (
    <>
      <PageHeading kicker="ADMIN OVERVIEW" title={`Welcome back, ${user.username}.`} description="Manage the campus with real student records and clear API status." />
      <section className="stats-grid">
        <StatCard label="Total students" value={loading ? "…" : students.length} detail="Student records from MongoDB" />
        <StatCard label="Active courses" value={loading ? "…" : courses.length} detail="Derived from student records" tone="white" icon="book" />
        <StatCard label="Average age" value={loading ? "…" : `${averageAge} yrs`} detail="Across the current roster" tone="peach" icon="trend" />
      </section>
      {error && <div className="inline-error">{error}</div>}
      <StudentDirectory students={students} loading={loading} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} courses={courses} onEdit={onEdit} onDelete={onDelete} onAdd={onAdd} limit={6} />
    </>
  );
}

function TeacherDashboard({ activeRoute, user, students, loading, error, search, setSearch, selectedCourse, setSelectedCourse, courses, onNavigate }) {
  const [academicOverview, setAcademicOverview] = useState({ attendance: [], marks: [] });
  const [overviewLoading, setOverviewLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (activeRoute !== "overview") {
      setOverviewLoading(false);
      return undefined;
    }

    Promise.all([
      request("/attendance/summary").catch(() => ({ summary: [] })),
      request("/marks").catch(() => ({ marks: [] }))
    ]).then(([attendanceData, marksData]) => {
      if (active) {
        setAcademicOverview({
          attendance: attendanceData.summary || [],
          marks: marksData.marks || []
        });
      }
    }).finally(() => {
      if (active) setOverviewLoading(false);
    });

    return () => { active = false; };
  }, [activeRoute]);

  if (activeRoute === "students") {
    return <StudentDirectory students={students} loading={loading} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} courses={courses} readOnly />;
  }
  if (activeRoute === "profile") {
    return <ProfilePanel user={user} role="teacher" />;
  }
if (activeRoute === "attendance") {
  return <AttendancePanel />;
}

if (activeRoute === "marks") {
  return <MarksPanel />;
}

if (activeRoute === "timetable") {
  return <TimetablePanel role="teacher" />;
}
  const attendanceAverage = academicOverview.attendance.length
    ? Math.round(academicOverview.attendance.reduce((total, item) => total + Number(item.attendancePercentage || 0), 0) / academicOverview.attendance.length)
    : 0;

  return (
    <section className="role-dashboard teacher-dashboard">
      <PageHeading kicker="TEACHER WORKSPACE" title={`Welcome back, ${user.username}.`} description="Manage your accessible classes and keep attendance and results up to date." />

      {error && <div className="inline-error">{error}</div>}
      <section className="stats-grid role-stats">
        <StatCard label="Accessible students" value={loading ? "…" : students.length} detail="Student records available to this role" />
        <StatCard label="Courses handled" value={loading ? "…" : courses.length} detail="Courses represented in accessible records" tone="white" icon="book" />
        <StatCard label="Average attendance" value={overviewLoading ? "…" : `${attendanceAverage}%`} detail="Across current attendance summaries" tone="peach" icon="clock" />
        <StatCard label="Marks records" value={overviewLoading ? "…" : academicOverview.marks.length} detail="Recorded results available to this role" tone="lime" icon="trend" />
      </section>

      <div className="role-dashboard-grid">
        <article className="panel teacher-quick-panel">
          <div className="panel-heading"><div><div className="section-kicker">QUICK ACCESS</div><h2>Teaching actions</h2></div></div>
          <div className="quick-action-grid">
            <button className="quick-action-card" onClick={() => onNavigate("attendance")}><span className="quick-action-icon"><Icon name="clock" /></span><span><strong>Attendance</strong><small>Record and review attendance</small></span><Icon name="arrow" size={17} /></button>
            <button className="quick-action-card" onClick={() => onNavigate("marks")}><span className="quick-action-icon peach"><Icon name="book" /></span><span><strong>Marks & Results</strong><small>Record and review student marks</small></span><Icon name="arrow" size={17} /></button>
            <button className="quick-action-card" onClick={() => onNavigate("timetable")}><span className="quick-action-icon white"><Icon name="clock" /></span><span><strong>Timetable</strong><small>View your scheduled classes</small></span><Icon name="arrow" size={17} /></button>
          </div>
        </article>

        <article className="panel teacher-profile-summary">
          <div className="section-kicker">YOUR PROFILE</div>
          <div className="compact-profile">
            <span className="profile-avatar large">{initials(user.username)}</span>
            <div><strong>{user.username}</strong><span>Teacher account</span></div>
          </div>
          <dl className="compact-profile-details">
            <div><dt>Role</dt><dd>Teacher</dd></div>
            <div><dt>User ID</dt><dd>{user.id || "Unavailable"}</dd></div>
          </dl>
          <button className="button button-soft" onClick={() => onNavigate("profile")}>View profile</button>
        </article>
      </div>

      <StudentDirectory students={students} loading={loading} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} courses={courses} readOnly limit={6} />
    </section>
  );
}


function StudentDashboard({ activeRoute, user, onNavigate }) {
  return <StudentDashboardPanel activeRoute={activeRoute} user={user} onNavigate={onNavigate} />;
}

function LandingPage({ onSignIn, onSignUp }) {
  function scrollTo(sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  }

  const features = [
    ["Student Management", "Organize student records, courses and profiles from one connected workspace.", "users"],
    ["Teacher Management", "Manage teacher accounts and academic responsibilities with role-aware access.", "users"],
    ["Attendance Tracking", "Record attendance and monitor percentages across academic activity.", "clock"],
    ["Marks & Results", "Manage subject marks, percentages and grades in a clear academic view.", "book"],
    ["Timetable Management", "View and coordinate weekly schedules for courses and classrooms.", "clock"],
    ["Reports & Analytics", "Turn campus records into clear institutional and academic insights.", "trend"],
    ["Role-Based Access", "Give admins, teachers and students focused access to permitted tools.", "check"]
  ];

  return (
    <div className="landing-page">
      <nav className="landing-nav" aria-label="Landing page navigation">
        <a className="landing-brand" href="#home" onClick={(event) => { event.preventDefault(); scrollTo("home"); }}>
          <span className="landing-brand-mark"><span /><span /><span /><span /></span>
          <span className="landing-brand-name">campus<span>flow</span></span>
        </a>
        <div className="landing-nav-links">
          <button onClick={() => scrollTo("home")}>Home</button>
          <button onClick={() => scrollTo("features")}>Features</button>
          <button onClick={() => scrollTo("about")}>About</button>
          <button onClick={() => scrollTo("contact")}>Contact</button>
        </div>
        <div className="landing-nav-actions">
          <button className="landing-signin" onClick={onSignIn}>Sign In</button>
          <button className="landing-get-started" onClick={onSignUp}>Sign Up</button>
        </div>
      </nav>

      <main>
        <section className="landing-hero" id="home">
          <div className="landing-hero-copy">
            <div className="landing-eyebrow"><span /> ROLE-BASED CAMPUS MANAGEMENT</div>
            <h1>Manage Your Campus. <em>Simplify</em> Your Academic Life.</h1>
            <p>CampusFlow brings students, teachers and academic operations together in one secure, role-based management platform.</p>
            <div className="landing-hero-actions">
              <button className="landing-primary-cta" onClick={onSignIn}>Sign In <Icon name="arrow" size={17} /></button>
              <button className="landing-secondary-cta" onClick={onSignUp}>Sign Up</button>
              <button className="landing-secondary-cta" onClick={() => scrollTo("features")}>Explore Features</button>
            </div>
            <div className="landing-account-note">Public registration is available for Teacher and Student accounts. Students must use an existing numeric student ID.</div>
          </div>
          <div className="landing-preview" aria-label="CampusFlow dashboard preview">
            <div className="landing-preview-glow" />
            <div className="landing-preview-window">
              <div className="landing-preview-bar"><span /><span /><span /><small>CampusFlow workspace</small></div>
              <div className="landing-preview-body">
                <aside><strong>CF</strong><i /><i /><i /><i /></aside>
                <div className="landing-preview-content">
                  <div className="landing-preview-heading"><div><small>OVERVIEW</small><strong>Campus snapshot</strong></div><span /></div>
                  <div className="landing-preview-stats"><div><small>Students</small><strong>Records</strong></div><div><small>Courses</small><strong>Courses</strong></div><div><small>Attendance</small><strong>Insights</strong></div></div>
                  <div className="landing-preview-chart"><div className="landing-preview-chart-title"><strong>Academic activity</strong><small>This week</small></div><div className="landing-preview-bars"><i /><i /><i /><i /><i /><i /></div></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-features" id="features">
          <div className="landing-section-heading"><div className="landing-eyebrow"><span /> EVERYTHING IN ONE PLACE</div><h2>Built for every role on campus</h2><p>Connected tools keep academic work organized and permissions clear.</p></div>
          <div className="landing-feature-grid">
            {features.map(([title, description, icon]) => (
              <article className="landing-feature-card" key={title}>
                <span className="landing-feature-icon"><Icon name={icon} size={20} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-about" id="about">
          <div className="landing-about-copy">
            <div className="landing-eyebrow"><span /> ABOUT CAMPUSFLOW</div>
            <h2>Academic operations, made simpler.</h2>
            <p>CampusFlow helps educational institutions coordinate student records, attendance, marks, timetables and academic reporting. Each user gets a focused workspace based on their role, while administrators retain centralized control.</p>
          </div>
          <div className="landing-about-stats"><div><strong>3</strong><span>Focused roles</span></div><div><strong>1</strong><span>Connected workspace</span></div><div><strong>24/7</strong><span>Academic access</span></div></div>
        </section>
      </main>

      <footer className="landing-footer" id="contact">
        <div className="landing-footer-brand"><strong>campus<span>flow</span></strong><p>Role-based academic management for modern campuses.</p></div>
        <div className="landing-footer-links"><strong>Quick links</strong><button onClick={() => scrollTo("home")}>Home</button><button onClick={() => scrollTo("features")}>Features</button><button onClick={() => scrollTo("about")}>About</button></div>
        <div className="landing-footer-contact"><strong>Account access</strong><p>Contact your administrator to obtain or manage your account.</p></div>
        <div className="landing-footer-bottom">© {new Date().getFullYear()} CampusFlow. All rights reserved.</div>
      </footer>
    </div>
  );
}

function LoginModal({ open, onClose, onLogin, saving, canClose }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  if (!open) return null;
  function handleSubmit(event) {
    event.preventDefault();
    onLogin({ username, password });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && canClose) onClose(); }}>
      <section className="modal-card login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
        {canClose && <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>}
        <span className="modal-icon"><Icon name="users" size={21} /></span>
        <div className="section-kicker">WELCOME TO CAMPUSFLOW</div>
        <h2 id="login-title">Sign in to your campus.</h2>
        <p className="modal-description">Use your existing CampusFlow account to continue.</p>
        <form className="modal-form" onSubmit={handleSubmit}>
          <label>Username<input autoFocus autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
          <label>Password
            <div className="password-field">
              <input type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eyeOff" : "eye"} size={17} /></button>
            </div>
          </label>
          <button className="button button-dark modal-submit" disabled={saving}>{saving ? "Signing in..." : <>Sign in <Icon name="arrow" size={16} /></>}</button>
        </form>
      </section>
    </div>
  );
}

function SignUpModal({ open, onClose, onSuccess }) {
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
    studentId: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!form.name.trim() || !form.username.trim() || !form.email.trim() || !form.password || !form.confirmPassword) {
      setError("Please complete all required fields.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.role === "student" && (!Number.isInteger(Number(form.studentId)) || Number(form.studentId) < 1)) {
      setError("Enter a valid numeric student ID.");
      return;
    }

    setSaving(true);
    try {
      await request("/auth/register/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          ...(form.role === "student" ? { studentId: Number(form.studentId) } : {})
        })
      });
      onSuccess();
    } catch (signUpError) {
      setError(signUpError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card signup-modal" role="dialog" aria-modal="true" aria-labelledby="signup-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <span className="modal-icon modal-icon-lime"><Icon name="users" size={21} /></span>
        <div className="section-kicker">CREATE CAMPUSFLOW ACCOUNT</div>
        <h2 id="signup-title">Join your campus.</h2>
        <p className="modal-description">Public registration is available for Teacher and Student roles only.</p>
        <form className="modal-form signup-form" onSubmit={handleSubmit}>
          {error && <div className="signup-message error">{error}</div>}
          <label>Full Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <label>Username<input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required /></label>
          <label>Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <div className="form-row">
            <label>Password
              <div className="password-field">
                <input type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eyeOff" : "eye"} size={17} /></button>
              </div>
            </label>
            <label>Confirm Password
              <div className="password-field">
                <input type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required />
                <button type="button" className="password-toggle" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"} aria-pressed={showConfirmPassword}><Icon name={showConfirmPassword ? "eyeOff" : "eye"} size={17} /></button>
              </div>
            </label>
          </div>
          <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value, studentId: "" })}>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
          </select></label>
          {form.role === "student" && <label>Existing Student ID<input type="number" min="1" value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} required /><small>Use the numeric ID from an existing student record.</small></label>}
          <button className="button button-dark modal-submit" disabled={saving}>{saving ? "Creating account..." : <>Create account <Icon name="arrow" size={16} /></>}</button>
        </form>
      </section>
    </div>
  );
}

function StudentModal({ open, editing, form, setForm, onClose, onSubmit, saving }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card student-modal" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <span className="modal-icon modal-icon-lime"><Icon name={editing ? "users" : "plus"} size={21} /></span>
        <div className="section-kicker">{editing ? "UPDATE RECORD" : "NEW RECORD"}</div>
        <h2 id="student-modal-title">{editing ? "Edit student details" : "Add a student"}</h2>
        <form className="modal-form" onSubmit={onSubmit}>
          <label>Student name<input autoFocus value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required /></label>
          <div className="form-row"><label>Age<input type="number" min="1" value={form.age} onChange={(event) => setForm((current) => ({ ...current, age: event.target.value }))} required /></label><label>Course<input value={form.course} onChange={(event) => setForm((current) => ({ ...current, course: event.target.value }))} required /></label></div>
          <button className="button button-dark modal-submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Add student"}</button>
        </form>
      </section>
    </div>
  );
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("CampusFlow-token") || "");
  const [user, setUser] = useState(readStoredUser);
  const [activeRoute, setActiveRoute] = useState("overview");
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSignUpOpen, setIsSignUpOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));
  const [students, setStudents] = useState([]);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("All courses");
  const [isStudentOpen, setIsStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState({ name: "", age: "", course: "" });

  const role = user?.role || "";
  const courses = useMemo(() => [...new Set(students.map((student) => student.course).filter(Boolean))].sort(), [students]);
  const pageTitle = ROLE_NAV[role]?.find((item) => item.id === activeRoute)?.label || "Overview";

  useEffect(() => {
    function syncRoute() {
      if (!user?.role) {
        setActiveRoute("landing");
        setIsLoginOpen(false);
        return;
      }

      const parsed = parseLocation();
      const allowed = ROLE_NAV[user.role]?.some((item) => item.id === parsed.page);
      if (parsed.role === user.role && allowed) {
        setActiveRoute(parsed.page);
      } else {
        const fallback = DEFAULT_ROUTE[user.role];
        setLocation(user.role, fallback);
        setActiveRoute(fallback);
      }
    }

    syncRoute();
    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, [user]);

  useEffect(() => {
    function handleAuthExpired() {
      localStorage.removeItem("CampusFlow-user");
      setToken("");
      setUser(null);
      setStudents([]);
      setLoading(false);
      setError("");
      setIsLoginOpen(false);
      setToast("Your session has expired. Please sign in again.");
    }

    window.addEventListener("CampusFlow-auth-expired", handleAuthExpired);
    return () => window.removeEventListener("CampusFlow-auth-expired", handleAuthExpired);
  }, []);

  useEffect(() => {
    if (!token || !["admin", "teacher"].includes(role)) {
      return undefined;
    }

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

    return () => { active = false; };
  }, [token, role]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function navigate(page) {
    if (!role) return;
    setLocation(role, page);
    setActiveRoute(page);
  }

  async function handleLogin(credentials) {
    setSaving(true);
    setLoading(true);
    try {
      const data = await request("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      if (!data.token || !data.user || !VALID_ROLES.includes(data.user.role)) {
        throw new Error("The server returned an invalid authentication response.");
      }
      localStorage.setItem("CampusFlow-token", data.token);
      localStorage.setItem("CampusFlow-user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setLoading(data.user.role !== "student");
      setIsLoginOpen(false);
      setError("");
      setLocation(data.user.role, DEFAULT_ROUTE[data.user.role]);
      setActiveRoute(DEFAULT_ROUTE[data.user.role]);
      setToast(`Welcome, ${data.user.username}!`);
    } catch (loginError) {
      setLoading(false);
      setToast(loginError.message);
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("CampusFlow-token");
    localStorage.removeItem("CampusFlow-user");
    setToken("");
    setUser(null);
    setStudents([]);
    setLoading(false);
    setIsLoginOpen(false);
    window.history.replaceState(null, "", window.location.pathname);
    setToast("You have been signed out.");
  }

  function openCreateStudent() {
    setEditingStudent(null);
    setForm({ name: "", age: "", course: "" });
    setIsStudentOpen(true);
  }

  function openEditStudent(student) {
    setEditingStudent(student);
    setForm({ name: student.name || "", age: String(student.age ?? ""), course: student.course || "" });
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
    try {
      const data = await request(isEditing ? `/students/${editingStudent.id}` : "/students", {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: form.name.trim(), age: Number(form.age), course: form.course.trim() }),
      });
      if (!data.student) throw new Error("The server did not return the saved student.");
      setStudents((current) => isEditing
        ? current.map((student) => String(student.id) === String(editingStudent.id) ? data.student : student)
        : [...current, data.student]);
      setIsStudentOpen(false);
      setToast(isEditing ? "Student details updated." : "New student added.");
    } catch (saveError) {
      setToast(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteStudent(student) {
    if (!window.confirm(`Remove ${student.name} from the student roster?`)) return;
    try {
      await request(`/students/${student.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setStudents((current) => current.filter((entry) => String(entry.id) !== String(student.id)));
      setToast(`${student.name} was removed.`);
    } catch (deleteError) {
      setToast(deleteError.message);
    }
  }

  if (!token || !user) {
    return (
      <div className="app-shell landing-shell">
        <LandingPage onSignIn={() => setIsLoginOpen(true)} onSignUp={() => setIsSignUpOpen(true)} />
        <LoginModal open={isLoginOpen} onClose={() => setIsLoginOpen(false)} onLogin={handleLogin} saving={saving} canClose />
        <SignUpModal
          open={isSignUpOpen}
          onClose={() => setIsSignUpOpen(false)}
          onSuccess={() => {
            setIsSignUpOpen(false);
            setIsLoginOpen(true);
            setToast("Your registration request has been submitted successfully. Please wait for Admin approval before signing in.");
          }}
        />
        {toast && <div className="toast-message" role="status">{toast}</div>}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar role={role} activeRoute={activeRoute} onNavigate={navigate} user={user} onLogout={handleLogout} />
      <main className="main-area">
        <Topbar title={pageTitle} role={role} canAdd={role === "admin" && ["overview", "students"].includes(activeRoute)} onAdd={openCreateStudent} />
        <div className="page-content">
          {role === "admin" && <AdminDashboard activeRoute={activeRoute} user={user} students={students} loading={loading} error={error} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} courses={courses} onAdd={openCreateStudent} onEdit={openEditStudent} onDelete={handleDeleteStudent} token={token} onToast={setToast} onLogout={handleLogout} />}
          {role === "teacher" && <TeacherDashboard activeRoute={activeRoute} user={user} students={students} loading={loading} error={error} search={search} setSearch={setSearch} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} courses={courses} onNavigate={navigate} />}
          {role === "student" && <StudentDashboard activeRoute={activeRoute} user={user} onNavigate={navigate} />}
          <footer className="page-footer"><span>CampusFlow · Role-based student management</span><span><i /> Session secured with JWT</span></footer>
        </div>
      </main>
      <StudentModal open={isStudentOpen} editing={Boolean(editingStudent)} form={form} setForm={setForm} onClose={() => setIsStudentOpen(false)} onSubmit={handleStudentSubmit} saving={saving} />
      {toast && <div className="toast-message" role="status"><span className="toast-mark"><Icon name="check" size={15} /></span>{toast}<button onClick={() => setToast("")} aria-label="Dismiss notification"><Icon name="close" size={15} /></button></div>}
    </div>
  );
}

export default App;
