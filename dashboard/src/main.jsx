import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import "./styles.css";

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5013").replace(/\/+$/, "");
const API = import.meta.env.PROD && import.meta.env.VITE_BACKEND_URL ? `${BACKEND_URL}/api` : "/api";
const roleLabel = {
  "full-admin": "Super Admin",
  "read-only-admin": "Admin Read Only",
  reporter: "Reporter",
};
const accessLevelLabels = {
  "full-access": "Read + Edit + Publish",
  "view-only": "View everything only",
  "submit-only": "Add posts → approval",
};
const hasFullAccess = (user) => user?.role === "full-admin" || user?.fullAccess === true;
const hasPermissionClient = (user, permission) => {
  if (hasFullAccess(user)) return true;
  if (Array.isArray(user?.permissions)) return user.permissions.includes(permission);
  if (user?.role === "read-only-admin" || user?.accessLevel === "view-only") {
    return ["dashboard.access","dashboard.stats.view","dashboard.activities.view","posts.read_published","posts.read_pending","users.view_team","users.view_public","services.view_jobs","services.view_branding","grievances.view","analytics.view","feedback.view"].includes(permission);
  }
  if (user?.role === "reporter" && user?.accountType !== "public-contributor" && user?.accountType !== "public-user") {
    if (user?.accessLevel === "full-access") return ["dashboard.access","dashboard.stats.view","posts.read_published","posts.read_pending","posts.create","posts.edit_own","posts.submit","media.upload_images","grievances.manage_assigned","feedback.view"].includes(permission);
    return ["dashboard.access","posts.read_published","posts.create","posts.edit_own","posts.submit","media.upload_images","grievances.manage_assigned","feedback.view"].includes(permission);
  }
  return false;
};
const isViewOnly = (user) => Array.isArray(user?.permissions)
  ? !user.permissions.some(p => ["posts.create","posts.edit_own","posts.edit_all","posts.submit","posts.publish"].includes(p))
  : user?.role === "read-only-admin" || user?.accessLevel === "view-only";
const canSubmitPosts = (user) => hasPermissionClient(user,"posts.create");
const userRoleLabel = (user) => user?.designation || (user?.role === "reporter" ? (user.accountType === "public-contributor" || user.accountType === "public-user" ? "Public User" : accessLevelLabels[user.accessLevel] || (user.fullAccess ? accessLevelLabels["full-access"] : accessLevelLabels["submit-only"])) : roleLabel[user?.role]);
// Shared designation and permission metadata used by Users and Service Applications.
// Keep permission identifiers aligned with server/index.js (PERMISSION_GROUPS).
const TEAM_DESIGNATIONS = [
  "Super Admin", "Administrator", "Reporter", "Senior Reporter",
  "District Bureau Chief", "State Bureau Chief", "Bureau Chief",
  "News Anchor", "Video Journalist", "Photojournalist", "Sub-Editor",
  "News Editor", "Content Writer", "Digital News Editor",
  "Social Media Manager", "Camera Operator", "Other",
];

const PERMISSION_SECTIONS = {
  "Dashboard Permissions": ["dashboard.access", "dashboard.stats.view", "dashboard.activities.view"],
  "Post Permissions": ["posts.read_published", "posts.read_pending", "posts.create", "posts.edit_own", "posts.edit_all", "posts.submit", "posts.approve", "posts.reject", "posts.publish", "posts.delete"],
  "Media Permissions": ["media.upload_images", "media.upload_videos", "media.manage", "media.delete"],
  "Editorial Permissions": ["editorial.categories.manage", "editorial.tags.manage", "editorial.headlines.edit", "editorial.content.manage"],
  "Grievance Permissions": ["grievances.view", "grievances.manage_assigned", "grievances.assign_reporters", "grievances.publish"],
  "User Management Permissions": ["users.view_team", "users.view_public", "users.edit", "users.block_public", "users.manage_permissions"],
  "Service Management Permissions": ["services.view_jobs", "services.manage_applications", "services.view_branding", "services.manage_branding"],
  "Analytics and Feedback": ["analytics.view", "feedback.view", "feedback.manage"],
  "Administrative Permissions": ["settings.manage", "admins.manage"],
};

const PERMISSION_LABELS = {
  "dashboard.access": "Access Admin Dashboard",
  "dashboard.stats.view": "View Dashboard Statistics",
  "dashboard.activities.view": "View Recent Activities",
  "posts.read_published": "Read / View Published Posts",
  "posts.read_pending": "Read / View Pending Posts",
  "posts.create": "Create New Posts",
  "posts.edit_own": "Edit Own Posts",
  "posts.edit_all": "Edit All Posts",
  "posts.submit": "Submit Posts for Approval",
  "posts.approve": "Approve Posts",
  "posts.reject": "Reject Posts",
  "posts.publish": "Publish Posts",
  "posts.delete": "Delete Posts",
  "media.upload_images": "Upload Images",
  "media.upload_videos": "Upload Videos",
  "media.manage": "Manage Uploaded Media",
  "media.delete": "Delete Uploaded Media",
  "editorial.categories.manage": "Manage Categories",
  "editorial.tags.manage": "Manage Tags",
  "editorial.headlines.edit": "Edit Headlines and Descriptions",
  "editorial.content.manage": "Manage News Content",
  "grievances.view": "View Grievances",
  "grievances.manage_assigned": "Manage Assigned Grievances",
  "grievances.assign_reporters": "Assign Reporters",
  "grievances.publish": "Publish Grievances",
  "users.view_team": "View India Voice Team",
  "users.view_public": "View Public Users",
  "users.edit": "Edit User Details",
  "users.block_public": "Block / Unblock Public Users",
  "users.manage_permissions": "Manage Team Permissions",
  "services.view_jobs": "View Job Applications",
  "services.manage_applications": "Approve / Reject Job Applications",
  "services.view_branding": "View Branding Requests",
  "services.manage_branding": "Manage Branding Requests",
  "analytics.view": "View Website Analytics",
  "feedback.view": "View User Feedback",
  "feedback.manage": "Manage Feedback",
  "settings.manage": "Manage Dashboard Settings",
  "admins.manage": "Manage Other Administrators",
};

const categories = [
  "क्षेत्रीय",
  "देश",
  "दुनिया",
  "राजनीति",
  "बिज़नेस",
  "तकनीक",
  "खेल",
  "ऑटो",
  "मनोरंजन",
  "एस्ट्रोलॉजी",
  "जीवन मंत्रा",
  "जरा हटके",
];

// Image upload limits (must match the backend multer config)
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 10;

function getPostImages(post) {
  const images = Array.isArray(post.images)
    ? post.images.filter((image) => typeof image === "string" && image.trim()).map((image) => image.trim())
    : [];
  if (images.length) return images;
  return typeof post.image === "string" && post.image.trim() ? [post.image.trim()] : [];
}

function resolveImageUrl(url) {
  return url.startsWith("/uploads/") ? `${BACKEND_URL}${url}` : url;
}

function PostThumbnail({ src, alt }) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => setFailed(!src), [src]);
  if (failed) return <span className="muted">No image</span>;
  return (
    <img
      src={resolveImageUrl(src)}
      alt={alt}
      onError={() => setFailed(true)}
      style={{ width: 72, height: 48, objectFit: "cover", borderRadius: 4, background: "#eee" }}
    />
  );
}

async function api(path, options = {}) {
  const token = localStorage.getItem("iv_token");
  // FormData must NOT get a manual Content-Type, the browser adds the multipart boundary itself.
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const response = await fetch(API + path, {
    ...options,
    headers: {
      ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && path !== "/auth/login") {
    localStorage.removeItem("iv_token");
    localStorage.removeItem("iv_user");
    window.dispatchEvent(new Event("iv-session-expired"));
  }
  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong");
    error.status = response.status;
    throw error;
  }
  return data;
}

const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("iv_user") || "null");
    } catch {
      return null;
    }
  });

  const value = useMemo(() => ({ user, setUser }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  return useContext(AuthContext);
}

function Protected() {
  const { user, setUser } = useAuth();
  const location = useLocation();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    setChecking(true);
    async function checkSession() {
      const token = localStorage.getItem("iv_token");
      if (!token) {
        localStorage.removeItem("iv_user");
        if (active) { setUser(null); setChecking(false); }
        return;
      }
      try {
        const data = await api("/auth/me");
        if (active) {
          localStorage.setItem("iv_user", JSON.stringify(data.user));
          setUser(data.user);
        }
      } catch (err) {
        if (err.status === 403) {
          localStorage.removeItem("iv_token");
          localStorage.removeItem("iv_user");
          if (active) setUser(null);
        }
        // Keep the cached session if the API is temporarily unavailable.
      } finally {
        if (active) setChecking(false);
      }
    }
    const expireSession = () => {
      localStorage.removeItem("iv_token");
      localStorage.removeItem("iv_user");
      setUser(null);
    };
    const onStorage = (event) => {
      if (event.key === "iv_token" && !event.newValue) expireSession();
    };
    window.addEventListener("iv-session-expired", expireSession);
    window.addEventListener("storage", onStorage);
    checkSession();
    return () => {
      active = false;
      window.removeEventListener("iv-session-expired", expireSession);
      window.removeEventListener("storage", onStorage);
    };
  }, [location.pathname, setUser]);

  if (checking) return <div className="loading-screen">Checking login...</div>;
  if (!user || !localStorage.getItem("iv_token")) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

function Login() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("iv_token", data.token);
      localStorage.setItem("iv_user", JSON.stringify(data.user));
      setUser(data.user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand-mark">IV</div>
        <h1>India Voice</h1>
        <p className="muted">Dashboard Login</p>
        <form onSubmit={submit}>
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" required />
          </label>
          <label>
            Password
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" required />
          </label>
          {error && <div className="error-box">{error}</div>}
          <button className="primary full" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
          <h3>user = admin@indiavoice.com</h3>
          <h3>password = Admin@123</h3>
        </form>
      </div>
    </div>
  );
}

function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [postsOpen, setPostsOpen] = useState(location.pathname.startsWith("/dashboard/posts"));
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (location.pathname.startsWith("/dashboard/posts")) setPostsOpen(true);
    setProfileOpen(false);
  }, [location.pathname]);

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Local logout still happens if the server session has already expired.
    }
    localStorage.removeItem("iv_token");
    localStorage.removeItem("iv_user");
    setUser(null);
    navigate("/login", { replace: true });
  }

  if (!hasPermissionClient(user,"dashboard.access")) {
    return <div className="login-page"><div className="login-card"><h2>Dashboard access not assigned</h2><p>Your India Voice account is active, but an administrator has not granted dashboard access.</p><button className="primary full" onClick={logout}>Logout</button></div></div>;
  }
  const canEdit = hasFullAccess(user);
  const canPost = canSubmitPosts(user);
  const canViewUsers = hasPermissionClient(user,"users.view_team") || hasPermissionClient(user,"users.view_public");
  const canViewServices = hasPermissionClient(user,"services.view_jobs") || hasPermissionClient(user,"services.view_branding");
  const canManageYoutube = hasPermissionClient(user,"editorial.content.manage") || hasPermissionClient(user,"settings.manage") || hasPermissionClient(user,"media.manage");
  const canViewGrievances = hasPermissionClient(user,"grievances.view") || hasPermissionClient(user,"grievances.manage_assigned");
  const canViewFeedback = hasPermissionClient(user,"feedback.view") || hasPermissionClient(user,"feedback.manage");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span>IV</span>
          <div>
            <b>India Voice</b>
            <small>{userRoleLabel(user) || "Admin Panel"}</small>
          </div>
        </div>
        <nav>
          <button className={location.pathname === "/dashboard" ? "nav-item active" : "nav-item"} onClick={() => navigate("/dashboard")}>
            <span>⌂</span> Dashboard
          </button>
          {canViewUsers && <button className={location.pathname.startsWith("/dashboard/users") ? "nav-item active" : "nav-item"} onClick={() => navigate("/dashboard/users")}><span>♟</span> Users</button>}
          {(hasPermissionClient(user,"posts.read_published") || hasPermissionClient(user,"posts.read_pending") || canPost) && <button className={location.pathname.startsWith("/dashboard/posts") ? "nav-item active" : "nav-item"} onClick={() => setPostsOpen((v) => !v)}><span>✎</span> Posts <span className="chevron">{postsOpen ? "⌃" : "⌄"}</span></button>}
          {postsOpen && (
            <div className="subnav">
              {canPost && (
                <button onClick={() => navigate("/dashboard/posts/add")} className={location.pathname === "/dashboard/posts/add" ? "subactive" : ""}>
                  Add Post
                </button>
              )}
              <button onClick={() => navigate("/dashboard/posts")} className={location.pathname === "/dashboard/posts" ? "subactive" : ""}>
                All Posts
              </button>
            </div>
          )}
          {canViewGrievances && <button className={location.pathname.startsWith("/dashboard/grievances") ? "nav-item active" : "nav-item"} onClick={() => navigate("/dashboard/grievances")}><span>⚑</span> Manage Grievance</button>}
          {canViewFeedback && <button className={location.pathname.startsWith("/dashboard/grievance-feedback") ? "nav-item active" : "nav-item"} onClick={() => navigate("/dashboard/grievance-feedback")}><span>✉</span> Grievance Feedback</button>}
          {canViewServices && <button className={location.pathname.startsWith("/dashboard/services") ? "nav-item active" : "nav-item"} onClick={() => navigate("/dashboard/services")}><span>▣</span> Service Applications</button>}
          {canManageYoutube && <button className={location.pathname.startsWith("/dashboard/youtube-videos") ? "nav-item active" : "nav-item"} onClick={() => navigate("/dashboard/youtube-videos")}><span>▶</span> Live TV Videos</button>}
        </nav>
        <div className="sidebar-bottom">
          <div className="role-chip">{userRoleLabel(user)}</div>
        </div>
      </aside>

      <div className="content-shell">
        <header className="topbar">
          <span className="top-title">Dashboard</span>
          <div className="profile-wrap">
            <button className="profile-button" onClick={() => setProfileOpen((v) => !v)}>
              <span className="avatar">{user?.name?.[0] || "U"}</span>
              <span>
                <b>{user?.name}</b>
                <small>{userRoleLabel(user)}</small>
              </span>
              <span>⌄</span>
            </button>
            {profileOpen && (
              <div className="profile-menu">
                <div className="profile-name">{user?.name}</div>
                <div className="profile-email">{user?.email}</div>
                <button onClick={logout}>Logout</button>
              </div>
            )}
          </div>
        </header>
        <main className="main-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function DashboardHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState({publishedPosts:0,pendingPosts:0,rejectedPosts:0,indiaVoiceTeam:0,publicUsers:0});
  const [activities, setActivities] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active=true;
    if (user?.role==="full-admin" || (user?.permissions||[]).includes("dashboard.stats.view")) api("/admin/dashboard/stats").then(data=>{if(active)setStats(data.stats||{});}).catch(err=>{if(active)setError(err.message);});
    if (user?.role==="full-admin" || (user?.permissions||[]).includes("dashboard.activities.view")) {
      api("/admin/dashboard/activity").then(data=>{if(active)setActivities(data.activities||[]);}).catch(()=>{});
    }
    return ()=>{active=false;};
  }, [user?.id]);
  const canViewStats=user?.role==="full-admin"||(user?.permissions||[]).includes("dashboard.stats.view");
  const cards=[
    ["Published Posts",stats.publishedPosts,"published"],
    ["Pending Posts",stats.pendingPosts,"pending"],
    ["Rejected Posts",stats.rejectedPosts,"rejected"],
    ["India Voice Team",stats.indiaVoiceTeam,"team"],
    ["Public Users",stats.publicUsers,"users"],
  ];
  return <section>
    <div className="page-head"><div><h2>Dashboard</h2><p>Welcome back. Manage your India Voice content from here.</p></div></div>
    {error && <div className="error-box">{error}</div>}
    <div className="notice blue">You are now using the India Voice admin dashboard.</div>
    {canViewStats&&<div className="stats stats-five">{cards.map(([label,value,kind])=><div className={`stat stat-${kind}`} key={kind}><span>{label}</span><strong>{value ?? 0}</strong></div>)}</div>}
    <div className="dashboard-grid">
      <div className="panel"><div className="panel-title">Recent Activities</div>
        {activities.map(item=><div className="activity" key={item.id}><div><b>{item.title}</b><small>{item.type} · {item.by} · {item.date?new Date(item.date).toLocaleString():""}</small></div><span className={`status ${item.status}`}>{item.status}</span></div>)}
        {!activities.length && <p className="muted">No recent activities available for your permissions.</p>}
      </div>
      <div className="panel"><div className="panel-title">Organization</div>
        <div className="role-row"><b>Account</b><span>{user?.designation || roleLabel[user?.role] || "Team Member"}</span></div>
        <div className="role-row"><b>Access</b><span>{user?.role==="full-admin"?"Super Admin":`${(user?.permissions||[]).length} assigned permissions`}</span></div>
      </div>
    </div>
  </section>;
}


function UsersPage() {
  const { user } = useAuth();
  const [tab,setTab]=useState("team"), [team,setTeam]=useState([]), [publicUsers,setPublicUsers]=useState([]);
  const [search,setSearch]=useState(""), [designationFilter,setDesignationFilter]=useState("all"), [statusFilter,setStatusFilter]=useState("all"), [activityFilter,setActivityFilter]=useState("all");
  const [error,setError]=useState(""), [loading,setLoading]=useState(true), [selected,setSelected]=useState(null), [detail,setDetail]=useState(null);
  const [permissionTarget,setPermissionTarget]=useState(null), [selectedPermissions,setSelectedPermissions]=useState([]), [designation,setDesignation]=useState(""), [customDesignation,setCustomDesignation]=useState("");
  const [page,setPage]=useState(1); const pageSize=10;
  const isSuperAdmin=user?.role==="full-admin";
  const canEdit= isSuperAdmin || (user?.permissions||[]).includes("users.edit");
  const canManagePermissions=isSuperAdmin || (user?.permissions||[]).includes("users.manage_permissions") || (user?.permissions||[]).includes("admins.manage");
  const canBlock=isSuperAdmin || (user?.permissions||[]).includes("users.block_public");
  async function load(){
    setLoading(true);setError("");
    try{
      const canTeam=isSuperAdmin || (user?.permissions||[]).includes("users.view_team");
      const canPublic=isSuperAdmin || (user?.permissions||[]).includes("users.view_public");
      const [u,p]=await Promise.all([canTeam||canPublic?api("/users"):Promise.resolve({users:[]}),canPublic?api("/admin/public-users"):Promise.resolve({users:[]})]);
      setTeam((u.users||[]).filter(x=>x.accountType==="internal-team"));
      setPublicUsers(p.users||[]);
    }catch(e){setError(e.message);}
    finally{setLoading(false);}
  }
  useEffect(()=>{load();},[user?.id]);
  async function openProfile(account){
    setSelected(account);setDetail(null);
    if(account.accountType!=="internal-team"){
      try{setDetail(await api(`/admin/public-users/${account.id}`));}catch(e){setError(e.message);}
    }
  }
  async function updateAccount(account,body){
    try{await api(`/users/${account.id}`,{method:"PATCH",body:JSON.stringify(body)});await load();setError("");}
    catch(e){setError(e.message);}
  }
  function openPermissionEditor(account){
    setPermissionTarget(account);setSelectedPermissions(account.permissions||[]);setDesignation(account.designation||(account.role==="read-only-admin"?"Administrator":"Reporter"));setCustomDesignation("");
  }
  async function savePermissions(){
    if(!permissionTarget)return;
    try{
      await api(`/users/${permissionTarget.id}/permissions`,{method:"PATCH",body:JSON.stringify({permissions:selectedPermissions,designation,customDesignation})});
      setPermissionTarget(null);await load();
    }catch(e){setError(e.message);}
  }
  const list=tab==="team"?team:publicUsers;
  const filtered=list.filter(x=>{
    const text=`${x.name||""} ${x.email||""} ${x.mobile||""} ${x.designation||""} ${(x.serviceActivities||[]).join(" ")}`.toLowerCase();
    return text.includes(search.toLowerCase()) &&
      (tab!=="team"||designationFilter==="all"||x.designation===designationFilter) &&
      (statusFilter==="all"||(x.blocked?"blocked":x.status||"active")===statusFilter) &&
      (tab!=="public"||activityFilter==="all"||(x.serviceActivities||[]).includes(activityFilter));
  });
  const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize)), visible=filtered.slice((page-1)*pageSize,page*pageSize);
  function switchTab(next){setTab(next);setSearch("");setPage(1);setDesignationFilter("all");setStatusFilter("all");setActivityFilter("all");}
  return <section>
    <div className="page-head"><div><h2>User Management</h2><p>Manage authorized India Voice employees and registered public service users.</p></div><button className="secondary" onClick={load}>Refresh</button></div>
    {error&&<div className="error-box">{error}</div>}
    <div className="post-tabs account-tabs">
      <button className={tab==="team"?"selected":""} onClick={()=>switchTab("team")}>India Voice Team ({team.length})</button>
      <button className={tab==="public"?"selected":""} onClick={()=>switchTab("public")}>Public Users ({publicUsers.length})</button>
    </div>
    <div className="toolbar user-filters">
      <input placeholder="Search name, email, mobile..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
      {tab==="team"?<select value={designationFilter} onChange={e=>{setDesignationFilter(e.target.value);setPage(1);}}><option value="all">All designations</option>{TEAM_DESIGNATIONS.map(x=><option key={x}>{x}</option>)}</select>:
      <select value={activityFilter} onChange={e=>{setActivityFilter(e.target.value);setPage(1);}}><option value="all">All service activities</option>{["Grievance User","Job Applicant","Branding Client","Public Contributor","General Website User"].map(x=><option key={x}>{x}</option>)}</select>}
      <select value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setPage(1);}}><option value="all">All account statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="blocked">Blocked</option></select>
    </div>
    <div className="panel table-panel"><table>
      <thead><tr>{tab==="team"?<><th>Name / Email</th><th>Mobile</th><th>Designation</th><th>Account Status</th><th>Permissions</th><th>Date Joined</th><th>Actions</th></>:<><th>Name / Email</th><th>Mobile</th><th>Service Activity</th><th>Status</th><th>Registered</th><th>Actions</th></>}</tr></thead>
      <tbody>{visible.map(x=><tr key={x.id}>
        <td><button className="title-link" onClick={()=>openProfile(x)}>{x.name||"Unnamed User"}</button><small>{x.email}</small></td>
        <td>{x.mobile||"—"}</td>
        {tab==="team"?<>
          <td><span className="role-badge">{x.designation||"Team Member"}</span></td>
          <td><span className={`status ${x.blocked?"blocked":x.status||"active"}`}>{x.blocked?"Blocked":x.status||"Active"}</span></td>
          <td>{(x.permissions||[]).length} assigned</td><td>{x.joinedAt?new Date(x.joinedAt).toLocaleDateString():"—"}</td>
          <td className="row-actions"><button onClick={()=>openProfile(x)}>View</button>{canManagePermissions&&x.role!=="full-admin"&&(isSuperAdmin?true:(["read-only-admin"].includes(x.role)?(user?.permissions||[]).includes("admins.manage"):(user?.permissions||[]).includes("users.manage_permissions")))&&(isSuperAdmin||(x.permissions||[]).every(p=>(user?.permissions||[]).includes(p)))&&<button onClick={()=>openPermissionEditor(x)}>Access</button>}{canEdit&&x.role!=="full-admin"&&<button onClick={()=>updateAccount(x,{status:(x.status||"active")==="active"?"inactive":"active"})}>{(x.status||"active")==="active"?"Deactivate":"Activate"}</button>}</td>
        </>:<>
          <td>{(x.serviceActivities||[]).map(a=><span className="role-badge" key={a}>{a}</span>)}</td>
          <td><span className={`status ${x.blocked?"blocked":x.status||"active"}`}>{x.blocked?"Blocked":x.status||"Active"}</span></td>
          <td>{x.createdAt?new Date(x.createdAt).toLocaleDateString():"—"}</td>
          <td className="row-actions"><button onClick={()=>openProfile(x)}>View</button>{canBlock&&<button onClick={()=>updateAccount(x,{blocked:!x.blocked,blockMessage:x.blocked?"": "Blocked by administrator"})}>{x.blocked?"Unblock":"Block"}</button>}</td>
        </>}
      </tr>)}
      {!loading&&!visible.length&&<tr><td colSpan={tab==="team"?7:6} className="muted">No users found for these filters.</td></tr>}
      {loading&&<tr><td colSpan={tab==="team"?7:6} className="muted">Loading users...</td></tr>}
      </tbody></table></div>
    <div className="pagination"><span>Page {page} of {totalPages} · {filtered.length} accounts</span><div><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal user-profile-modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-head"><div><h3>{selected.name}</h3><p>{selected.email}</p></div><button onClick={()=>setSelected(null)}>✕</button></div>
      <div className="detail-grid"><div><small>Mobile</small><b>{selected.mobile||"—"}</b></div><div><small>Account Type</small><b>{selected.accountType==="internal-team"?"India Voice Team":"Public User"}</b></div><div><small>Designation</small><b>{selected.designation||"—"}</b></div><div><small>Status</small><b>{selected.blocked?"Blocked":selected.status||"Active"}</b></div><div><small>Registered</small><b>{selected.createdAt?new Date(selected.createdAt).toLocaleString():"—"}</b></div><div><small>Joined Team</small><b>{selected.joinedAt?new Date(selected.joinedAt).toLocaleString():"—"}</b></div></div>
      {selected.accountType==="internal-team"?<><h4>Assigned Permissions</h4><div className="permission-summary">{(selected.permissions||[]).map(p=><span className="role-badge" key={p}>{PERMISSION_LABELS[p]||p}</span>)}{!selected.permissions?.length&&"No dashboard permissions assigned."}</div>{selected.jobApplication&&<><h4>Approved Job Application</h4><div className="detail-grid"><div><small>Applied Position</small><b>{selected.jobApplication.position||"—"}</b></div><div><small>Qualification</small><b>{selected.jobApplication.qualification||"—"}</b></div><div><small>Experience</small><b>{selected.jobApplication.experience||"—"}</b></div><div><small>Approved On</small><b>{selected.jobApplication.approvedAt?new Date(selected.jobApplication.approvedAt).toLocaleString():"—"}</b></div></div></>}</>:<><h4>Service History</h4>{detail?<div className="service-history"><p>Grievances: {(detail.grievances||[]).length}</p><p>Job applications: {(detail.jobApplications||[]).length}</p><p>Branding requests: {(detail.brandingRequests||[]).length}</p>{[...(detail.grievances||[]).map(x=>({label:`Grievance: ${x.title||"Submitted"}`,status:x.status||"pending",date:x.createdAt})),...(detail.jobApplications||[]).map(x=>({label:`Job Application: ${x.position||"Application"}`,status:x.status,date:x.createdAt})),...(detail.brandingRequests||[]).map(x=>({label:`Branding Request: ${x.brandingType||"Branding"}`,status:x.status,date:x.createdAt}))].map((x,i)=><div className="activity" key={i}><b>{x.label}</b><span className={`status ${x.status}`}>{x.status}</span><small>{x.date?new Date(x.date).toLocaleDateString():""}</small></div>)}</div>:<p className="muted">Loading service history...</p>}</>}
      <div className="modal-actions"><button onClick={()=>setSelected(null)}>Close</button></div>
    </div></div>}
    {permissionTarget&&<div className="modal-backdrop" onClick={()=>setPermissionTarget(null)}><div className="modal permission-modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-head"><div><h3>Manage Team Access</h3><p>{permissionTarget.name} · select only the access this person needs</p></div><button onClick={()=>setPermissionTarget(null)}>✕</button></div>
      <label>Designation<select value={designation} disabled={permissionTarget.role==="read-only-admin"} onChange={e=>setDesignation(e.target.value)}>{TEAM_DESIGNATIONS.filter(x=>x!=="Super Admin").map(x=><option key={x}>{x}</option>)}</select></label>
      {designation==="Other"&&<label>Custom Designation<input value={customDesignation} onChange={e=>setCustomDesignation(e.target.value)} placeholder="Enter designation"/></label>}
      <div className="permission-toolbar"><b>{selectedPermissions.length} permissions selected</b><div><button onClick={()=>setSelectedPermissions(Object.values(PERMISSION_SECTIONS).flat().filter(p=>isSuperAdmin||(user?.permissions||[]).includes(p)))}>Select All</button><button onClick={()=>setSelectedPermissions([])}>Clear All</button></div></div>
      <div className="permission-groups">{Object.entries(PERMISSION_SECTIONS).map(([group,keys])=><fieldset key={group}><legend>{group}</legend>{keys.map(key=><label className="permission-check" key={key}><input type="checkbox" disabled={!isSuperAdmin&&!(user?.permissions||[]).includes(key)} checked={selectedPermissions.includes(key)} onChange={e=>setSelectedPermissions(old=>e.target.checked?[...old,key]:old.filter(x=>x!==key))}/>{PERMISSION_LABELS[key]}</label>)}</fieldset>)}</div>
      <div className="modal-actions"><button onClick={()=>setPermissionTarget(null)}>Cancel</button><button className="primary" onClick={savePermissions}>Save Access</button></div>
    </div></div>}
  </section>;
}

function PostsPage() {
  const { user } = useAuth();
  const canEdit = hasPermissionClient(user,"posts.edit_all") || hasFullAccess(user);
  const canDelete = hasPermissionClient(user,"posts.delete");
  const canApprove = hasPermissionClient(user,"posts.approve");
  const canReject = hasPermissionClient(user,"posts.reject");
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const requestId = useRef(0);

  async function load() {
    const currentRequestId = ++requestId.current;
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (search.trim()) params.set("search", search.trim());
      const data = await api(`/posts${params.toString() ? `?${params.toString()}` : ""}`);
      if (currentRequestId !== requestId.current) return;
      setPosts(data.posts || []);
      setError("");
    } catch (err) {
      if (currentRequestId === requestId.current) setError(err.message);
    }
  }

  useEffect(() => {
    const timer = setTimeout(load, 150);
    return () => {
      clearTimeout(timer);
      requestId.current += 1;
    };
  }, [statusFilter, categoryFilter, search]);

  async function approve(id) {
    try { await api(`/posts/${id}/approve`, { method: "POST" }); await load(); } catch (err) { setError(err.message); }
  }

  async function reject(id) {
    const reason = window.prompt("Optional rejection reason:");
    if (reason === null) return;
    try { await api(`/posts/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }); await load(); }
    catch (err) { setError(err.message); }
  }

  async function del(id) {
    if (!window.confirm("Delete this post?")) return;
    try { await api(`/posts/${id}`, { method: "DELETE" }); await load(); } catch (err) { setError(err.message); }
  }

  return (
    <section>
      <div className="page-head">
        <div><h2>All Posts</h2><p>See published news, drafts and approval articles category wise.</p></div>
        {canSubmitPosts(user) && <button className="primary" onClick={() => navigate("/dashboard/posts/add")}>＋ Add Post</button>}
      </div>
      {error && <div className="error-box">{error}</div>}
      <div className="post-tabs">
        <button onClick={() => setStatusFilter("all")}>All</button>
        <button onClick={() => setStatusFilter("published")}>Published</button>
        <button onClick={() => setStatusFilter("draft")}>Drafts</button>
        <button onClick={() => setStatusFilter("pending")}>Pending</button>
        <button onClick={() => setStatusFilter("rejected")}>Rejected</button>
      </div>
      <div className="filters">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Status</option><option value="published">Published</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="draft">Drafts</option>
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        <button onClick={() => { setStatusFilter("published"); setCategoryFilter("all"); setSearch(""); }}>Published News</button>
        <input placeholder="Search Posts" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="panel table-panel">
        <table className="posts-table">
          <thead><tr><th>Image</th><th>Title</th><th>Area</th><th>Author / Assigned Reporter</th><th>Categories</th><th>Tags</th><th>Status / Date</th><th>Actions</th></tr></thead>
          <tbody>
            {posts.length ? posts.map((p) => (
              <tr key={p.id}>
                <td><PostThumbnail src={getPostImages(p)[0]} alt={p.title || "News image"} /></td>
                <td>{(canEdit || (hasPermissionClient(user,"posts.edit_own") && p.authorId===user?.id)) ? <button className="title-link" onClick={() => navigate(`/dashboard/posts/edit/${p.id}`)}>{p.title || "(no title)"}</button> : <span>{p.title || "(no title)"}</span>}</td>
                <td>{p.areaName || "—"}</td>
                <td>{p.authorName}{p.assignedReporterName ? <small>Reporter: {p.assignedReporterName}</small> : null}</td>
                <td>{(p.categories || []).join(", ") || "—"}</td>
                <td>{(p.tags || []).join(", ") || "—"}</td>
                <td><span className={`status ${p.status}`}>{p.status}</span><small>{new Date(p.updatedAt).toLocaleString()}</small></td>
                <td className="actions">
                  {canApprove && p.status === "pending" && <button onClick={() => approve(p.id)} className="approve">Approve / Publish</button>}
                  {canReject && p.status === "pending" && <button onClick={() => reject(p.id)} className="danger-text">Reject</button>}
                  {(canEdit || (hasPermissionClient(user,"posts.edit_own") && p.authorId===user?.id)) && <button onClick={() => navigate(`/dashboard/posts/edit/${p.id}`)}>Edit</button>}
                  {canDelete && <button onClick={() => del(p.id)} className="danger-text">Delete</button>}
                </td>
              </tr>
            )) : <tr><td colSpan="8" className="muted">No posts found for this filter.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RichEditor({ value, onChange }) {
  const ref = useRef(null);
  const [mode, setMode] = useState("visual");
  useEffect(() => {
    if (mode === "visual" && ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || "";
  }, [value, mode]);
  function cmd(command, arg = null) {
    document.execCommand(command, false, arg);
    onChange(ref.current?.innerHTML || "");
    ref.current?.focus();
  }

  return (
    <div className="editor-wrap">
      <div className="editor-tabs">
        <button type="button" className={mode === "visual" ? "selected" : ""} onClick={() => setMode("visual")}>Visual</button>
        <button type="button" className={mode === "code" ? "selected" : ""} onClick={() => setMode("code")}>Code</button>
      </div>
      {mode === "visual" && (
        <div className="editor-toolbar">
          <select onChange={(e) => cmd("formatBlock", e.target.value)} defaultValue="p"><option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option></select>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("bold"); }}><b>B</b></button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("italic"); }}><i>I</i></button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("insertUnorderedList"); }}>☷</button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("insertOrderedList"); }}>☷</button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("formatBlock", "blockquote"); }}>❝</button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("justifyLeft"); }}>≡</button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("justifyCenter"); }}>≡</button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); cmd("justifyRight"); }}>≡</button>
          <button type="button" onMouseDown={(e) => { e.preventDefault(); const url = window.prompt("Link URL (https://...)"); if (url && /^https?:\/\/|^mailto:|^\//i.test(url.trim())) cmd("createLink", url.trim()); }}>🔗</button>
        </div>
      )}
      {mode === "visual" ? (
        <div ref={ref} className="rich-editor" contentEditable suppressContentEditableWarning onInput={(e) => onChange(e.currentTarget.innerHTML)} />
      ) : (
        <textarea className="rich-editor" style={{ width: "100%", border: 0, fontFamily: "monospace", fontSize: 13 }} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      <div className="word-count">Word count: {(value.replace(/<[^>]+>/g, " ").trim().match(/\S+/g) || []).length}</div>
    </div>
  );
}

function AddPost({ edit = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const canPublish = hasPermissionClient(user,"posts.publish");
  const canSubmitForReview = hasPermissionClient(user,"posts.submit");
  const canUploadImages = hasPermissionClient(user,"media.upload_images");
  const [loadedAuthorId,setLoadedAuthorId]=useState("");
  const [form, setForm] = useState({ title: "", summary: "", content: "", categories: [], tags: [], images: [], visibility: "public", excludeFromGoogleNews: false, breakingUpdate: false });
  const [loading, setLoading] = useState(edit);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);

  // ---- Multiple image upload state ----
  const [selectedFiles, setSelectedFiles] = useState([]); // files chosen but not uploaded yet
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const previews = useMemo(
    () => selectedFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [selectedFiles],
  );
  // Free the temporary preview URLs when the list changes or the page closes.
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  useEffect(() => {
    if (!edit || !id) return;
    let active = true;
    api(`/posts/${id}`)
      .then((data) => {
        if (!active) return;
        const post = data.post;
        setLoadedAuthorId(post.authorId || post.assignedReporterId || "");
        setForm({
          title: post.title || "",
          summary: post.summary || post.excerpt || "",
          content: post.content || "",
          categories: Array.isArray(post.categories) ? post.categories : [],
          tags: Array.isArray(post.tags) ? post.tags : [],
          images: getPostImages(post),
          visibility: post.visibility || "public",
          excludeFromGoogleNews: Boolean(post.excludeFromGoogleNews),
          breakingUpdate: Boolean(post.breakingUpdate),
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [edit, id]);

  function chooseImages(e) {
    setUploadError("");
    const picked = Array.from(e.target.files || []);
    const valid = picked.filter((file) => IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_SIZE);
    if (valid.length !== picked.length) setUploadError("Only JPG, PNG, WEBP or GIF files up to 5 MB are allowed. Some files were skipped.");
    const room = Math.max(0, MAX_IMAGES - form.images.length);
    if (valid.length + selectedFiles.length > room) setUploadError(`You can have at most ${MAX_IMAGES} images per post.`);
    setSelectedFiles((current) => [...current, ...valid].slice(0, room));
    e.target.value = ""; // lets the user pick the same file again
  }
  function removeSelected(index) {
    setSelectedFiles((current) => current.filter((_, i) => i !== index));
  }
  function removeUploaded(url) {
    setForm((current) => ({ ...current, images: current.images.filter((x) => x !== url) }));
  }
  function makeCover(url) {
    setForm((current) => ({ ...current, images: [url, ...current.images.filter((x) => x !== url)] }));
  }
  async function uploadImages() {
    if (!selectedFiles.length || uploading || saving) return;
    const filesToUpload = [...selectedFiles];
    setUploading(true);
    setUploadError("");
    try {
      const body = new FormData();
      filesToUpload.forEach((file) => body.append("images", file)); // field name must be "images"
      const data = await api("/uploads/images", { method: "POST", body });
      if (!Array.isArray(data.images) || data.images.length !== filesToUpload.length) {
        throw new Error("The server did not return all uploaded image URLs.");
      }
      setForm((current) => ({ ...current, images: [...current.images, ...data.images] }));
      setSelectedFiles((current) => current.filter((file) => !filesToUpload.includes(file)));
    } catch (err) {
      setUploadError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function save(action) {
    if (saving || uploading) return;
    setMessage("");
    setError("");
    if (selectedFiles.length) {
      setError("You have selected images that are not uploaded yet. Click Upload first or remove them.");
      return;
    }
    setSaving(true);
    try {
      const path = edit ? `/posts/${id}` : "/posts";
      const data = await api(path, { method: edit ? "PUT" : "POST", body: JSON.stringify({ ...form, action }) });
      setMessage(action === "publish" ? "Article published successfully." : action === "review" ? "Article submitted for review." : "Draft saved successfully.");
      if (!edit && action !== "draft") navigate(`/dashboard/posts/edit/${data.post.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="loading">Loading post...</div>;
  if (isViewOnly(user)) return <div className="notice blue">This account has view-only access.</div>;
  if (edit && !hasPermissionClient(user,"posts.edit_all") && !(hasPermissionClient(user,"posts.edit_own") && loadedAuthorId===user?.id)) {
    const contentText = typeof window === "undefined"
      ? form.content.replace(/<[^>]*>/g, " ")
      : new DOMParser().parseFromString(form.content, "text/html").body.textContent || "";
    return (
      <section>
        <div className="page-head"><div><h2>{form.title || "News post"}</h2><p>Reporter accounts can view news but cannot edit it.</p></div><button onClick={() => navigate("/dashboard/posts")}>Back to All Posts</button></div>
        <div className="panel">
          <p><b>Summary:</b> {form.summary || "—"}</p>
          <p className="mt-4 whitespace-pre-wrap"><b>Content:</b> {contentText || "—"}</p>
          <p className="mt-4"><b>Categories:</b> {form.categories.join(", ") || "—"}</p>
          <p className="mt-2"><b>Tags:</b> {form.tags.join(", ") || "—"}</p>
          {form.images.length > 0 && <div className="thumb-grid">{form.images.map((url) => <div className="thumb" key={url}><img src={resolveImageUrl(url)} alt="" /></div>)}</div>}
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="page-head">
        <div><h2>{edit ? "Edit Post" : "Add New Post"}</h2><p>Create and manage your news article.</p></div>
        <div className="head-actions"><button onClick={() => setPreview(true)}>Preview</button>{canSubmitForReview && <button className="primary" disabled={saving || uploading} onClick={() => save("review")}>{saving ? "Saving…" : "Submit for Review"}</button>}{canPublish && <button className="primary" disabled={saving || uploading} onClick={() => save("publish")}>{saving ? "Saving…" : "Publish"}</button>}</div>
      </div>
      {error && <div className="error-box">{error}</div>}
      <div className="editor-layout">
        <div className="editor-main">
          <input className="post-title" placeholder="Add title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <label className="summary-label">News Summary <span>(संक्षिप्त 3-4 वाक्य)</span><textarea className="summary" placeholder="अखबार के लिए संक्षिप्त सार..." value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></label>
          <RichEditor value={form.content} onChange={(content) => setForm({ ...form, content })} />
        </div>
        <aside className="editor-side">
          <div className="side-box">
            <div className="side-title">Publish <span>⌃</span></div>
            <div className="publish-status"><span>Status:</span> {edit ? "Saved" : "Draft"}</div>
            <div className="publish-status">◉ Visibility: <b>{form.visibility}</b></div>
            <div className="side-buttons"><button disabled={saving || uploading} onClick={() => save("draft")}>{saving ? "Saving…" : "Save Draft"}</button><button onClick={() => setPreview(true)}>Preview</button></div>
            {canPublish && <button className="primary full" disabled={saving || uploading} onClick={() => save("publish")}>{saving ? "Saving…" : "Publish"}</button>}
            {canSubmitForReview && <button className="primary full" disabled={saving || uploading} onClick={() => save("review")}>{saving ? "Saving…" : "Submit for Review"}</button>}
          </div>
          <div className="side-box"><div className="side-title">Categories <span>⌃</span></div><div className="category-list">{categories.map((c) => <label key={c}><input type="checkbox" checked={form.categories.includes(c)} onChange={(e) => setForm({ ...form, categories: e.target.checked ? [...form.categories, c] : form.categories.filter((x) => x !== c) })} />{c}</label>)}</div></div>
          <div className="side-box"><div className="side-title">Tags <span>⌃</span></div><input placeholder="tag1, tag2, tag3" value={form.tags.join(", ")} onChange={(e) => setForm({ ...form, tags: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /><small>Separate tags with commas</small></div>

          <div className="side-box">
            <div className="side-title">Images <span>⌃</span></div>
            {canUploadImages ? <label className="upload-btn">
              Select images
              <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={chooseImages} disabled={uploading || saving} hidden />
            </label> : <small>Your account does not have image upload access.</small>}
            <small>JPG, PNG, WEBP, GIF · max 5 MB each · up to {MAX_IMAGES} images</small>

            {previews.length > 0 && (
              <>
                <div className="thumb-grid">
                  {previews.map((p, i) => (
                    <div className="thumb" key={p.url}>
                      <img src={p.url} alt={p.file.name} />
                      <button type="button" title="Remove" onClick={() => removeSelected(i)}>×</button>
                    </div>
                  ))}
                </div>
                <button type="button" className="primary full" disabled={uploading || saving} onClick={uploadImages}>
                  {uploading ? "Uploading…" : `Upload ${previews.length} image${previews.length > 1 ? "s" : ""}`}
                </button>
              </>
            )}

            {uploadError && <div className="error-box">{uploadError}</div>}

            {form.images.length > 0 && (
              <>
                <div className="side-title uploaded-title">Uploaded ({form.images.length})</div>
                <div className="thumb-grid">
                  {form.images.map((url, i) => (
                    <div className="thumb" key={url}>
                      <img src={resolveImageUrl(url)} alt={`Uploaded ${i + 1}`} />
                      {i === 0 ? <span className="cover-tag">Cover</span> : <button type="button" className="make-cover" onClick={() => makeCover(url)}>Make cover</button>}
                      <button type="button" title="Remove" onClick={() => removeUploaded(url)}>×</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="side-box"><div className="side-title">Google News <span>⌃</span></div><label className="checkbox-line"><input type="checkbox" checked={form.excludeFromGoogleNews} onChange={(e) => setForm({ ...form, excludeFromGoogleNews: e.target.checked })} /> Exclude from Google News Sitemap</label></div>
          <div className="side-box"><div className="side-title">Breaking Update <span>⌃</span></div><label className="checkbox-line"><input type="checkbox" checked={form.breakingUpdate} onChange={(e) => setForm({ ...form, breakingUpdate: e.target.checked })} /> breaking-update (Flash News Marquee)</label></div>
        </aside>
      </div>
      {message && <div className="toast">{message}</div>}
      {preview && (
        <div className="modal-backdrop">
          <div className="preview-modal">
            <div className="modal-head"><h3>Preview</h3><button onClick={() => setPreview(false)}>×</button></div>
            <article className="article-preview">
              <div className="preview-meta">{form.categories.join(" • ") || "News"} • {user?.name}</div>
              <h1>{form.title || "Untitled Article"}</h1>
              <p className="preview-summary">{form.summary}</p>
              {form.images.length > 0 && <div className="preview-images">{form.images.map((url) => <img key={url} src={resolveImageUrl(url)} alt="" />)}</div>}
              <div dangerouslySetInnerHTML={{ __html: form.content || "<p>No content yet.</p>" }} />
            </article>
          </div>
        </div>
      )}
    </section>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unexpected dashboard error" };
  }

  componentDidCatch(error) {
    console.error("Dashboard render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="loading-screen">
          <div className="error-box" style={{ maxWidth: 520 }}>
            <b>Dashboard could not render this page.</b>
            <div style={{ marginTop: 6 }}>{this.state.message}</div>
            <button className="primary" style={{ marginTop: 12 }} onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}


function GrievanceManager({ feedbackMode = false }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const canPublish = hasPermissionClient(user,"grievances.publish");
  const canManageFeedback = hasPermissionClient(user,"feedback.manage");
  const canDelete = user?.role === "full-admin";

  async function load() {
    try {
      const d = await api(feedbackMode ? "/grievance-feedback" : "/grievances");
      setItems(feedbackMode ? d.feedback || [] : d.grievances || []);
      setError("");
    } catch (e) {
      setError(e.message || "Unable to load records");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { setLoading(true); load(); }, [feedbackMode]);

  async function action(url, method = "POST") {
    if (method === "DELETE" && !window.confirm("Delete this record?")) return;
    try { await api(url, { method }); await load(); } catch (e) { setError(e.message || "Action failed"); }
  }

  async function viewImage(url) {
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      setError("Please allow pop-ups to view the grievance image.");
      return;
    }
    try {
      const token = localStorage.getItem("iv_token");
      const response = await fetch(resolveImageUrl(url), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Could not load grievance image");
      }
      const objectUrl = URL.createObjectURL(await response.blob());
      popup.location.href = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      setError("");
    } catch (e) {
      popup.close();
      setError(e.message || "Could not load grievance image");
    }
  }

  const heads = feedbackMode ? ["Type", "Post / Grievance", "Feedback", "Submitted By", "Date", "Action"] : ["Grievance", "Area", "Vidhan Sabha", "Parishad", "Submitted By", "Status", "Date", "Actions"];
  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h2>{feedbackMode ? "Grievance Feedback" : "Manage Grievance"}</h2>
          <p>{feedbackMode ? "Feedback sent by users on their published grievances and published news." : "Review community grievances, publish approved items or delete them."}</p>
        </div>
        <button onClick={load}>↻ Refresh</button>
      </div>
      {error && <div className="error-box">{error}</div>}
      <div className="panel table-panel">
        <table>
          <thead><tr>{heads.map((x) => <th key={x}>{x}</th>)}</tr></thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                {feedbackMode ? (
                  <>
                    <td><span className={`status ${item.type === "news" ? "published" : "pending"}`}>{item.type === "news" ? "News" : "Grievance"}</span></td>
                    <td><b>{item.grievanceTitle}</b></td>
                    <td style={{ whiteSpace: "pre-wrap" }}>{item.message}</td>
                    <td>{item.userName}</td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                    <td>{canManageFeedback && <button className="danger-text" onClick={() => action(`/grievance-feedback/${item.id}`, "DELETE")}>Delete</button>}</td>
                  </>
                ) : (
                  <>
                    <td>
                      <b>{item.title}</b>
                      <div className="muted">{item.description}</div>
                      {item.image && <button type="button" className="title-link" onClick={() => viewImage(item.image)}>View image</button>}
                    </td>
                    <td>{item.areaName}</td>
                    <td>{item.vidhanSabha || "—"}</td>
                    <td>{item.parishad || "—"}</td>
                    <td>{item.authorName}</td>
                    <td><span className={`status ${item.status}`}>{item.status}</span></td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                    <td>
                      {(canPublish || canDelete) && (
                        <div className="row-actions">
                          {canPublish && item.status !== "published" && <button className="approve" onClick={() => action(`/grievances/${item.id}/publish`)}>Publish</button>}
                          {canDelete && <button className="danger-text" onClick={() => action(`/grievances/${item.id}`, "DELETE")}>Delete</button>}
                        </div>
                      )}
                    </td>
                  </>
                )}
              </tr>
            ))}
            {!loading && items.length === 0 && <tr><td colSpan={heads.length} className="muted">No records found.</td></tr>}
            {loading && <tr><td colSpan={heads.length} className="muted">Loading...</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

async function openServiceFile(filename) {
  if (/^https?:\/\//i.test(filename)) {
    window.open(filename, "_blank", "noopener,noreferrer");
    return;
  }
  const tab = window.open("about:blank", "_blank");
  const token = localStorage.getItem("iv_token");
  try {
    const response = await fetch(`${BACKEND_URL}/uploads/${encodeURIComponent(filename)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!response.ok) throw new Error("Could not access this document");
    const blob = await response.blob(); const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url; else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) { if (tab) tab.close(); throw error; }
}

function ServiceSubmissions() {
  const {user}=useAuth();
  const [jobs,setJobs]=useState([]),[brands,setBrands]=useState([]),[filter,setFilter]=useState("all"),[query,setQuery]=useState("");
  const [error,setError]=useState(""),[loading,setLoading]=useState(true),[selected,setSelected]=useState(null),[approvalTarget,setApprovalTarget]=useState(null);
  const [designation,setDesignation]=useState("Reporter"),[customDesignation,setCustomDesignation]=useState(""),[permissions,setPermissions]=useState([]);
  const canManageApplications=hasPermissionClient(user,"services.manage_applications");
  const canManageBranding=hasPermissionClient(user,"services.manage_branding");
  async function load(){setLoading(true);setError("");try{const data=await api("/admin/service-submissions");setJobs(data.jobApplications||[]);setBrands(data.brandingRequests||[]);}catch(e){setError(e.message);}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  async function updateBranding(id,status){try{await api(`/admin/service-submissions/branding/${id}/status`,{method:"PATCH",body:JSON.stringify({status})});await load();}catch(e){setError(e.message);}}
  function beginApproval(application){setApprovalTarget(application);setDesignation("Reporter");setCustomDesignation("");setPermissions([]);}
  async function approveJob(){
    if(!approvalTarget)return;
    try{await api(`/admin/service-submissions/job/${approvalTarget.id}/approve`,{method:"PATCH",body:JSON.stringify({designation,customDesignation,permissions})});setApprovalTarget(null);setSelected(null);await load();}
    catch(e){setError(e.message);}
  }
  async function rejectJob(application){
    const reason=window.prompt("Optional reason for rejecting this application:");if(reason===null)return;
    try{await api(`/admin/service-submissions/job/${application.id}/reject`,{method:"PATCH",body:JSON.stringify({reason})});setSelected(null);await load();}
    catch(e){setError(e.message);}
  }
  const rows=[...jobs.map(x=>({...x,kind:"Job Application",type:"job",displayName:x.applicantName,email:x.applicantEmail,detail:x.position})),...brands.map(x=>({...x,kind:x.brandingType==="individual"?"Individual Branding":"Organization Branding",type:"branding",displayName:x.fullName||x.contactName||x.organizationName,email:x.email||x.officialEmail,detail:x.organizationName||x.profession||(x.services||[]).join(", ")}))]
    .filter(x=>filter==="all"||x.status===filter)
    .filter(x=>`${x.displayName||""} ${x.email||""} ${x.id||""} ${x.detail||""}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  const jobFields=selected?.type==="job"?[
    ["Applicant",selected.applicantName],["Email",selected.applicantEmail],["Mobile",selected.mobile],["Date of Birth",selected.dateOfBirth],
    ["State",selected.state],["District",selected.district],["City",selected.city],["Full Address",selected.address],
    ["Applied Position",selected.position],["Current Organization",selected.currentOrganization||selected.organization],["Experience",selected.experience],
    ["Qualification",selected.qualification],["Specialization",selected.specialization],["Skills",selected.skills],["Languages",selected.languages],["Reason for Joining",selected.motivation]
  ]:[];
  const brandingFields=selected?.type==="branding"?(selected.brandingType==="individual"?[
    ["Full Name",selected.fullName],["Email",selected.email||selected.userEmail],["Mobile",selected.mobile],
    ["State",selected.state],["District",selected.district],["City",selected.city],
    ["Profession / Occupation",selected.profession],["Personal Brand Name",selected.brandName],["Social Media Links",selected.socialLinks],
    ["Selected Services",selected.services],["Target Audience",selected.targetAudience],["Budget Range",selected.budget],
    ["Preferred Completion Date",selected.timeline],["Branding Requirements",selected.description],
    ["Submitted",selected.createdAt?new Date(selected.createdAt).toLocaleString():"—"]
  ]:[
    ["Organization Name",selected.organizationName],["Organization Type",selected.organizationType],["Contact Person",selected.contactName],
    ["Designation",selected.designation],["Official Email",selected.officialEmail||selected.userEmail],["Mobile",selected.mobile],["Website",selected.website],
    ["State",selected.state],["District",selected.district],["City",selected.city],["Office Address",selected.address],
    ["Selected Services",selected.services],["Target Audience",selected.targetAudience],["Budget Range",selected.budget],
    ["Expected Timeline",selected.timeline],["Organization Description",selected.description],
    ["Submitted",selected.createdAt?new Date(selected.createdAt).toLocaleString():"—"]
  ]):[];
  const detailFields=selected?.type==="job"?jobFields:brandingFields;
  return <section>
    <div className="page-head"><div><h2>Service Applications</h2><p>Review job applications and branding requests submitted through the public website.</p></div><button className="secondary" onClick={load}>Refresh</button></div>
    {error&&<div className="error-box">{error}</div>}
    <div className="toolbar" style={{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, ID or service..."/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
    <div className="panel"><div className="table-wrap"><table><thead><tr><th>Service</th><th>Applicant / Contact</th><th>Email</th><th>Position / Details</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead><tbody>
      {rows.map(item=><tr key={`${item.type}-${item.id}`}><td>{item.kind}</td><td>{item.displayName||"—"}</td><td>{item.email||"—"}</td><td>{item.detail||"—"}</td><td><span className={`status ${item.status}`}>{item.status}</span></td><td>{item.createdAt?new Date(item.createdAt).toLocaleString():"—"}</td><td><div className="row-actions">
        {item.resume&&<button onClick={()=>openServiceFile(item.resume).catch(e=>setError(e.message))}>Resume</button>}
        {item.profilePhoto&&<button onClick={()=>openServiceFile(item.profilePhoto).catch(e=>setError(e.message))}>Photo</button>}
        {(item.referenceFiles||[]).map(file=><button key={file} onClick={()=>openServiceFile(file).catch(e=>setError(e.message))}>Reference</button>)}
        <button onClick={()=>setSelected(item)}>Details</button>
        {item.type==="job"&&canManageApplications&&item.status==="pending"&&<><button className="approve" onClick={()=>beginApproval(item)}>Review & Approve</button><button className="danger-text" onClick={()=>rejectJob(item)}>Reject</button></>}
        {item.type==="branding"&&canManageBranding&&item.status==="pending"&&<><button className="approve" onClick={()=>updateBranding(item.id,"approved")}>Approve</button><button className="danger-text" onClick={()=>updateBranding(item.id,"rejected")}>Reject</button></>}
      </div></td></tr>)}
      {!loading&&!rows.length&&<tr><td colSpan="7" className="muted">No service submissions found.</td></tr>}
      {loading&&<tr><td colSpan="7" className="muted">Loading submissions...</td></tr>}
    </tbody></table></div></div>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal service-detail-modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-head"><div><h3>{selected.type==="job"?"Job Application Details":selected.kind}</h3><p>{selected.displayName||selected.applicantName} · {selected.email||selected.applicantEmail}</p></div><button onClick={()=>setSelected(null)}>✕</button></div>
      <div className="detail-grid">{detailFields.map(([label,value])=><div key={label}><small>{label}</small><b>{Array.isArray(value)?value.join(", "):value||"—"}</b></div>)}</div>
      <div className="detail-status-row"><b>Status:</b> <span className={`status ${selected.status}`}>{selected.status}</span></div>
      <div className="modal-actions"><button className="secondary" onClick={()=>setSelected(null)}>Close</button>{selected.type==="job"&&selected.resume&&<button className="primary" onClick={()=>openServiceFile(selected.resume).catch(e=>setError(e.message))}>Open Resume</button>}{selected.type==="branding"&&(selected.referenceFiles||[]).map((file,index)=><button key={file} className="primary" onClick={()=>openServiceFile(file).catch(e=>setError(e.message))}>Open Reference{(selected.referenceFiles||[]).length>1?` ${index+1}`:""}</button>)}</div>
    </div></div>}
    {approvalTarget&&<div className="modal-backdrop" onClick={()=>setApprovalTarget(null)}><div className="modal permission-modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-head"><div><h3>Approve Job Application</h3><p>Assign a designation and explicit permissions to {approvalTarget.applicantName}.</p></div><button onClick={()=>setApprovalTarget(null)}>✕</button></div>
      <label>Designation<select value={designation} onChange={e=>setDesignation(e.target.value)}>{TEAM_DESIGNATIONS.filter(x=>x!=="Super Admin").map(x=><option key={x}>{x}</option>)}</select></label>
      {designation==="Other"&&<label>Custom Designation<input value={customDesignation} onChange={e=>setCustomDesignation(e.target.value)} placeholder="Enter designation"/></label>}
      <div className="permission-toolbar"><b>{permissions.length} permissions selected</b><div><button onClick={()=>setPermissions(Object.values(PERMISSION_SECTIONS).flat().filter(p=>user?.role==="full-admin"||(user?.permissions||[]).includes(p)))}>Select All</button><button onClick={()=>setPermissions([])}>Clear All</button></div></div>
      <div className="permission-groups">{Object.entries(PERMISSION_SECTIONS).map(([group,keys])=><fieldset key={group}><legend>{group}</legend>{keys.map(key=><label className="permission-check" key={key}><input type="checkbox" disabled={user?.role!=="full-admin"&&!(user?.permissions||[]).includes(key)} checked={permissions.includes(key)} onChange={e=>setPermissions(old=>e.target.checked?[...old,key]:old.filter(x=>x!==key))}/>{PERMISSION_LABELS[key]}</label>)}</fieldset>)}</div>
      <div className="modal-actions"><button onClick={()=>setApprovalTarget(null)}>Cancel</button><button className="primary" onClick={approveJob}>Confirm Approval & Assign Access</button></div>
    </div></div>}
  </section>;
}

function LiveTvVideosPage() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [savingThumb, setSavingThumb] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const canUploadImage = hasPermissionClient(user, "media.upload_images");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [videosData, configData] = await Promise.all([
        api("/admin/youtube-videos"),
        api("/admin/live-tv-config"),
      ]);
      setVideos(videosData.videos || []);
      setThumbnailUrl(configData.thumbnailUrl || "");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveThumbnail(nextUrl) {
    setError("");
    setMessage("");
    setSavingThumb(true);
    try {
      const data = await api("/admin/live-tv-config", {
        method: "PATCH",
        body: JSON.stringify({ thumbnailUrl: nextUrl }),
      });
      setThumbnailUrl(data.thumbnailUrl || "");
      setMessage(data.thumbnailUrl ? "Home page Live TV thumbnail saved." : "Home page Live TV thumbnail reset to default.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingThumb(false);
    }
  }

  async function uploadThumbnailFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    setUploadingThumb(true);
    try {
      const form = new FormData();
      form.append("images", file);
      const token = localStorage.getItem("iv_token");
      const res = await fetch(`${BACKEND_URL}/api/uploads/images`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Thumbnail upload failed");
      const uploadedUrl = data.images?.[0] || "";
      if (uploadedUrl) {
        await saveThumbnail(uploadedUrl);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setUploadingThumb(false);
      e.target.value = "";
    }
  }

  async function addVideo(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await api("/admin/youtube-videos", {
        method: "POST",
        body: JSON.stringify({ title, url }),
      });
      setTitle("");
      setUrl("");
      setMessage("YouTube video added to /livetv.");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeVideo(id) {
    if (!window.confirm("Remove this YouTube video from /livetv?")) return;
    setError("");
    setMessage("");
    try {
      await api(`/admin/youtube-videos/${id}`, { method: "DELETE" });
      setMessage("YouTube video removed.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h2>Live TV — YouTube Videos</h2>
          <p>Add YouTube video links shown beside the Live TV player on /livetv.</p>
        </div>
        <button className="secondary" onClick={load}>Refresh</button>
      </div>
      {error && <div className="error-box">{error}</div>}
      {message && <div className="notice">{message}</div>}

      <div className="panel" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Home Page Live TV Thumbnail</h3>
        <p className="muted" style={{ margin: "0 0 12px", fontSize: 12 }}>
          Configure the thumbnail image shown on the home page Live TV card.
        </p>
        <div className="toolbar" style={{ padding: 0, border: 0, marginBottom: thumbnailUrl ? 12 : 0 }}>
          <input
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="Paste thumbnail image URL (https://...)"
            style={{ flex: "2 1 320px" }}
          />
          {canUploadImage && (
            <label className="secondary" style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
              {uploadingThumb ? "Uploading..." : "Upload Image"}
              <input type="file" accept="image/*" onChange={uploadThumbnailFile} style={{ display: "none" }} disabled={uploadingThumb} />
            </label>
          )}
          <button className="primary" type="button" onClick={() => saveThumbnail(thumbnailUrl)} disabled={savingThumb}>
            {savingThumb ? "Saving..." : "Save Thumbnail"}
          </button>
          {thumbnailUrl && (
            <button className="secondary" type="button" onClick={() => saveThumbnail("")} disabled={savingThumb}>
              Reset
            </button>
          )}
        </div>
        {thumbnailUrl && (
          <img
            src={resolveImageUrl(thumbnailUrl)}
            alt="Live TV Thumbnail Preview"
            style={{ width: 220, aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 6, border: "1px solid #e5e7eb" }}
          />
        )}
      </div>

      <form className="panel" style={{ padding: 16, marginBottom: 16 }} onSubmit={addVideo}>
        <div className="toolbar" style={{ padding: 0, border: 0, marginBottom: 0 }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Video title (optional)"
            style={{ flex: "1 1 220px" }}
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste YouTube link (e.g. https://www.youtube.com/watch?v=...)"
            required
            style={{ flex: "2 1 320px" }}
          />
          <button className="primary" type="submit" disabled={saving}>
            {saving ? "Adding..." : "Add YouTube Video"}
          </button>
        </div>
      </form>

      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thumbnail</th>
                <th>Title</th>
                <th>YouTube Link</th>
                <th>Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((v) => (
                <tr key={v.id}>
                  <td>
                    <img
                      src={v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`}
                      alt={v.title}
                      style={{ width: 96, height: 54, objectFit: "cover", borderRadius: 6, display: "block" }}
                    />
                  </td>
                  <td><b>{v.title || "India Voice Video"}</b></td>
                  <td>
                    <a href={v.url} target="_blank" rel="noreferrer" style={{ color: "#2563eb", wordBreak: "break-all" }}>
                      {v.url}
                    </a>
                  </td>
                  <td>{v.createdAt ? new Date(v.createdAt).toLocaleString() : "—"}</td>
                  <td>
                    <div className="row-actions">
                      <button className="danger-text" onClick={() => removeVideo(v.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && videos.length === 0 && (
                <tr>
                  <td colSpan="5" className="muted">No YouTube videos added yet.</td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan="5" className="muted">Loading videos...</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<DashboardHome />} />
            <Route path="/dashboard/users" element={<UsersPage />} />
            <Route path="/dashboard/posts" element={<PostsPage />} />
            <Route path="/dashboard/posts/add" element={<AddPost />} />
            <Route path="/dashboard/posts/edit/:id" element={<AddPost edit />} />
            <Route path="/dashboard/grievances" element={<GrievanceManager />} />
            <Route path="/dashboard/grievance-feedback" element={<GrievanceManager feedbackMode />} />
            <Route path="/dashboard/services" element={<ServiceSubmissions />} />
            <Route path="/dashboard/youtube-videos" element={<LiveTvVideosPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </BrowserRouter>,
);