import React from "react";
import { Link as A, Outlet, useLocation, useNavigate } from "react-router-dom";
import { clearTokens } from "./api"; // was clearToken

/* Minimal Home icon (no deps) */
function HomeIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block" }}
    >
      <path d="M3 10.5 12 3l9 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-7h4v7h4a1 1 0 0 0 1-1V9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

/* Screen-reader-only helper */
const srOnly = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0,0,0,0)",
  whiteSpace: "nowrap",
  border: 0,
};

export default function Layout() {
  const nav = useNavigate();
  const loc = useLocation(); // preserved

  const logout = () => {
    clearTokens();
    nav("/sub-admin/login", { replace: true });
  };

  const isActive = (to, { exact = false } = {}) => {
    if (exact) return loc.pathname === to;
    return loc.pathname === to || loc.pathname.startsWith(to + "/");
  };

  return (
    <div style={s.app}>
      {/* Sidebar */}
      <aside style={s.aside}>
        <A
          to="/sub-admin"
          aria-label="Home"
          title="Home"
          style={{
            ...s.navItem,
            ...(isActive("/sub-admin", { exact: true }) ? s.navItemActive : null),
            display: "inline-flex",
            alignItems: "center",
            gap: 8
          }}
        >
          <HomeIcon size={18} />
          <span style={srOnly}>Home</span>
        </A>

        <div style={s.divider} />

        <A to="/sub-admin/branches"           style={{ ...s.navItem, ...(isActive("/sub-admin/branches") ? s.navItemActive : null) }}>Branches</A>
        <A to="/sub-admin/courses"            style={{ ...s.navItem, ...(isActive("/sub-admin/courses") ? s.navItemActive : null) }}>Courses</A>
        <A to="/sub-admin/batches"            style={{ ...s.navItem, ...(isActive("/sub-admin/batches") ? s.navItemActive : null) }}>Batches</A>
        <A to="/sub-admin/faculty"            style={{ ...s.navItem, ...(isActive("/sub-admin/faculty") ? s.navItemActive : null) }}>Faculty</A>
        <A to="/sub-admin/bulk-upload"        style={{ ...s.navItem, ...(isActive("/sub-admin/bulk-upload") ? s.navItemActive : null) }}>Bulk Upload</A>
        <A to="/sub-admin/feedback-responses" style={{ ...s.navItem, ...(isActive("/sub-admin/feedback-responses") ? s.navItemActive : null) }}>Feedback Responses</A>

        <div style={{ flexGrow: 1, minWidth: 0 }} />

        <button type="button" onClick={logout} style={s.logoutBtn}>Logout</button>
      </aside>

      {/* Main – full width, scrollable, light theme */}
      <main style={s.main}>
        {/* Scoped CSS guard: make sure all descendants respect the clamp */}
        <style
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: `
              .__clamp * {
                box-sizing: border-box;
                max-width: 100%;
              }
              .__clamp input, .__clamp select, .__clamp textarea, .__clamp button {
                max-width: 100%;
              }
              .__clamp table {
                width: 100%;
                border-collapse: collapse;
              }
              .__clamp {
                overflow-wrap: anywhere;
              }
            `
          }}
        />

        {/* Surface hides horizontal bleed; Clamp prevents overflow */}
        <div style={s.surface}>
          <div className="__clamp" style={s.clamp}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

const s = {
  /* Viewport-pinned shell */
  app: {
    position: "fixed",
    inset: 0,
    width: "100vw",
    height: "100vh",
    display: "grid",
    gridTemplateColumns: "260px 1fr",
    background: "linear-gradient(180deg, #f6faff 0%, #eef5ff 50%, #e9f2ff 100%)",
    overflow: "hidden", // scrolling in main
  },

  /* Sidebar */
  aside: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    gap: 10,
    padding: 16,
    background: "#ffffff",
    borderRight: "1px solid rgba(2, 6, 23, 0.06)",
    minWidth: 0,
  },
  navItem: {
    padding: "12px 14px",
    borderRadius: 14,
    textDecoration: "none",
    color: "#0b1440",
    fontWeight: 600,
    background: "#f8fafc",
    boxShadow: "inset 0 0 0 1px rgba(2, 6, 23, 0.06)",
    transition: "transform 120ms ease, box-shadow 120ms ease, background 120ms ease",
  },
  navItemActive: {
    background: "#e8f1ff",
    boxShadow: "inset 0 0 0 1px rgba(37, 99, 235, 0.35)",
    color: "#0b3a72",
    transform: "translateY(-1px)",
  },
  divider: {
    height: 1,
    background: "rgba(2, 6, 23, 0.08)",
    margin: "8px 0 12px",
  },
  logoutBtn: {
    marginTop: 8,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #e5e7eb",
    background: "#ffffff",
    cursor: "pointer",
    fontWeight: 700,
    color: "#0b1440",
    boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
  },

  /* Main area */
  main: {
    width: "100%",
    height: "100%",
    overflowY: "auto",
    overflowX: "hidden",
    padding: 24,
    background: "linear-gradient(180deg, rgba(232,241,255,0.6), rgba(232,241,255,0.25))",
    display: "flex",
    minWidth: 0,
  },

  /* White content surface – hides horizontal bleed */
  surface: {
    flex: 1,
    width: "100%",
    background: "#ffffff",
    border: "1px solid rgba(2, 6, 23, 0.06)",
    borderRadius: 16,
    boxShadow: "0 10px 24px rgba(2, 6, 23, 0.06)",
    boxSizing: "border-box",
    overflowX: "hidden",   // prevent bleed from inner shadows/margins
    minWidth: 0,
  },

  /* Clamp content; absolutely prevent overflow */
  clamp: {
    width: "100%",
    maxWidth: "min(1200px, 100%)",
    marginInline: "auto",
    padding: 24,
    boxSizing: "border-box",
    minWidth: 0,           // lets children shrink instead of overflow
    color: "#0b1440",
  },
};
