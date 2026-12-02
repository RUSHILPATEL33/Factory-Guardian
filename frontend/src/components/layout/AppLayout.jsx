import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, AlertTriangle, BarChart3, ChevronLeft, ChevronRight, CircleGauge,
  Command, LayoutDashboard, Menu, Moon, Settings, Sun, User, X, History,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { API_CONFIG_EVENT, checkApiHealth } from "../../services/api";

const navItems = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/engines", label: "Engine monitoring", icon: Activity },
  { to: "/prediction", label: "RUL prediction", icon: CircleGauge },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/history", label: "Prediction history", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
];

const pageTitles = {
  "/": "Overview",
  "/engines": "Engine monitoring",
  "/prediction": "RUL prediction",
  "/analytics": "Analytics",
  "/history": "Prediction history",
  "/settings": "Settings",
};

function ConnectionStatus() {
  const [connected, setConnected] = useState(null);
  const [checking, setChecking] = useState(false);

  async function check() {
    setChecking(true);
    try {
      await checkApiHealth();
      setConnected(true);
    } catch {
      setConnected(false);
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    check();
    const timer = window.setInterval(check, 30000);
    window.addEventListener(API_CONFIG_EVENT, check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(API_CONFIG_EVENT, check);
    };
  }, []);

  return (
    <button className="connection-status" onClick={check} title="Check backend connection" aria-label="Check backend connection">
      <span className={`connection-dot ${connected ? "is-connected" : connected === false ? "is-disconnected" : "is-checking"}`} />
      <span>{checking && connected === null ? "Connecting" : connected ? "API connected" : connected === false ? "API offline" : "Checking API"}</span>
    </button>
  );
}

export default function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const title = pageTitles[location.pathname] || "Factory Guardian";

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    document.title = `${title} — Factory Guardian`;
  }, [location.pathname, title]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Command size={19} strokeWidth={2.2} /></div>
          {!collapsed && <div className="brand-copy"><strong>factory<span>guardian</span></strong><small>INTELLIGENCE PLATFORM</small></div>}
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>

        {!collapsed && <div className="nav-caption">WORKSPACE</div>}
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`} title={collapsed ? label : undefined}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {to === "/prediction" && !collapsed && <span className="nav-new">AI</span>}
            </NavLink>
          ))}
        </nav>

        {!collapsed && (
          <div className="sidebar-bottom">
            <div className="system-card">
              <div className="system-icon"><Activity size={17} /></div>
              <div><strong>Predictive engine</strong><small>NASA C-MAPSS · FD001</small></div>
              <span className="system-live-dot" />
            </div>
            <div className="sidebar-footnote"><span className="footnote-line" />Detect. Predict. Prevent.</div>
          </div>
        )}
        <button className="collapse-toggle" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          {!collapsed && <span>Collapse menu</span>}
        </button>
      </aside>

      <section className="main-column">
        <header className="topbar">
          <div className="header-title">
            <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <div><div className="eyebrow">FACTORY GUARDIAN <span>/</span> WORKSPACE</div><h1>{title}</h1></div>
          </div>
          <div className="header-actions">
            <ConnectionStatus />
            <span className="header-divider" />
            <button className="icon-button theme-toggle" onClick={toggleTheme} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="profile-menu" ref={profileRef}>
              <button
                className="profile-chip"
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <span className="profile-avatar">FG</span>
                <div className="profile-copy"><strong>Operator</strong><small>Workspace</small></div>
                <ChevronRight size={15} className={`profile-chevron ${profileOpen ? "profile-chevron-open" : ""}`} />
              </button>
              {profileOpen && (
                <div className="profile-dropdown" role="menu">
                  <div className="profile-dropdown-header">
                    <span className="profile-avatar profile-avatar-large">FG</span>
                    <div><strong>Operator</strong><small>Factory Guardian workspace</small></div>
                  </div>
                  <button type="button" role="menuitem" onClick={() => navigate("/settings")}><User size={15} /><span>Workspace profile</span><ChevronRight size={14} /></button>
                  <button type="button" role="menuitem" onClick={() => navigate("/settings")}><Settings size={15} /><span>Settings</span><ChevronRight size={14} /></button>
                  <button type="button" role="menuitem" onClick={toggleTheme}><span className="profile-theme-icon">{theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}</span><span>{theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}</span></button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="app-footer"><span>Factory Guardian <b>·</b> Predictive maintenance intelligence</span><span><AlertTriangle size={13} /> Predictions are model estimates, not maintenance guarantees.</span></footer>
      </section>
    </div>
  );
}
