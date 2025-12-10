// frontend/src/subadmin/pages/FeedbackResponses.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { authFetch as authedFetch } from "../api"; // uses API base + Authorization

const pad = (n) => String(n).padStart(2, "0");
const fmtDateTime = (iso) => {
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  } catch {
    return iso || "";
  }
};

// Make a Date at local day start/end from <input type="date"> value (YYYY-MM-DD)
const dayStart = (yyyyMmDd) => {
  if (!yyyyMmDd) return null;
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
};
const dayEnd = (yyyyMmDd) => {
  if (!yyyyMmDd) return null;
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999);
};

export default function FeedbackResponses() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // independent filter sources (loaded once)
  const [branches, setBranches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);

  // selected filters (independent)
  const [branchId, setBranchId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");

  // NEW: date range filters
  const [fromDate, setFromDate] = useState(""); // "YYYY-MM-DD"
  const [toDate, setToDate] = useState("");     // "YYYY-MM-DD"

  // faculty id -> name map
  const [facultyMap, setFacultyMap] = useState({});

  // selection state
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);

  // Build query from selected filters — send both styles: branch & branch_id (same for course/batch)
  // Also push multiple common date param names so the backend can accept any of them.
  const queryString = useMemo(() => {
    const qs = new URLSearchParams();
    if (branchId) { qs.set("branch", branchId); qs.set("branch_id", branchId); }
    if (courseId) { qs.set("course", courseId); qs.set("course_id", courseId); }
    if (batchId)  { qs.set("batch", batchId);   qs.set("batch_id", batchId); }

    // ---- NEW: Date range params (server-side) ----
    // Common patterns: from/to, start_date/end_date, created_after/created_before
    if (fromDate) {
      qs.set("from", fromDate);
      qs.set("start_date", fromDate);
      qs.set("created_after", fromDate);
    }
    if (toDate) {
      qs.set("to", toDate);
      qs.set("end_date", toDate);
      qs.set("created_before", toDate);
    }

    qs.set("page_size", "500");
    return qs.toString();
  }, [branchId, courseId, batchId, fromDate, toDate]);

  // ---- Load all filter lists once (independent) ----
  useEffect(() => {
    (async () => {
      try {
        const [rb, rc, rbt] = await Promise.all([
          authedFetch(`/subadmin/branches/?page_size=1000`),
          authedFetch(`/subadmin/courses/?page_size=1000`),
          authedFetch(`/subadmin/batches/?page_size=1000`),
        ]);
        const [db, dc, dbt] = await Promise.all([rb.json(), rc.json(), rbt.json()]);
        setBranches(Array.isArray(db) ? db : (db.results || []));
        setCourses(Array.isArray(dc) ? dc : (dc.results || []));
        setBatches(Array.isArray(dbt) ? dbt : (dbt.results || []));
      } catch (e) {
        console.error("Failed to load filter lists:", e);
      }
    })();
  }, []);

  // -------- Client-side fallback filter (if backend ignores params) --------
  const applyClientFilter = (rows) => {
    const want = (val) => (val ?? val === 0) && String(val);
    const selBranch = want(branchId) ? String(branchId) : null;
    const selCourse = want(courseId) ? String(courseId) : null;
    const selBatch  = want(batchId)  ? String(batchId)  : null;

    const from = dayStart(fromDate);
    const to   = dayEnd(toDate);

    if (!selBranch && !selCourse && !selBatch && !from && !to) return rows;

    const idFrom = (r, keys) => {
      for (const k of keys) {
        const v = r?.[k];
        if (v && typeof v === "object" && v.id != null) return String(v.id);
        if (v != null && v !== "") return String(v);
      }
      return null;
    };

    return rows.filter((r) => {
      // branch/course/batch
      if (selBranch) {
        const rb = idFrom(r, ["branch", "branch_id", "branchId"]);
        if (rb !== selBranch) return false;
      }
      if (selCourse) {
        const rc = idFrom(r, ["course", "course_id", "courseId"]);
        if (rc !== selCourse) return false;
      }
      if (selBatch) {
        const rbt = idFrom(r, ["batch", "batch_id", "batchId"]);
        if (rbt !== selBatch) return false;
      }

      // ---- NEW: date range (client-side) ----
      if (from || to) {
        const created = r?.created_at ? new Date(r.created_at) : null;
        if (!created || isNaN(created.getTime())) return false;
        if (from && created < from) return false;
        if (to && created > to) return false;
      }

      return true;
    });
  };

  // ---- Load responses when queryString changes (single source of truth) ----
  const lastQSRef = useRef("");
  useEffect(() => {
    (async () => {
      const qs = queryString;
      if (lastQSRef.current === qs && items.length && !loading) return;
      lastQSRef.current = qs;

      setLoading(true);
      setErr("");
      try {
        const url = `/feedback-responses/${qs ? `?${qs}` : ""}`;
        const res = await authedFetch(url);
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`HTTP ${res.status} ${txt || ""}`.trim());
        }
        const data = await res.json();
        const raw = Array.isArray(data) ? data : (data.results || []);
        const filtered = applyClientFilter(raw);
        setItems(filtered);

        // collect faculty ids to pretty-print ratings
        const ids = new Set();
        filtered.forEach((r) => {
          if (r?.faculty_ratings && typeof r.faculty_ratings === "object") {
            Object.keys(r.faculty_ratings).forEach((k) => {
              const id = Number(k);
              if (Number.isFinite(id)) ids.add(id);
            });
          }
        });
        if (ids.size) await hydrateFacultyNames([...ids]);
      } catch (e) {
        console.error("Fetch responses failed:", e);
        setItems([]);
        setErr(e?.message || "Failed to fetch");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  // hydrate faculty ids -> names
  const hydrateFacultyNames = async (ids) => {
    const missing = ids.filter((id) => facultyMap[id] === undefined);
    if (!missing.length) return;
    try {
      let res = await authedFetch(`/subadmin/faculty/?ids=${missing.join(",")}&page_size=1000`);
      if (!res.ok) res = await authedFetch(`/subadmin/faculty/?page_size=1000`);
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.results || []);
        const m = {};
        list.forEach((f) => (m[f.id] = f.name));
        setFacultyMap((prev) => ({ ...prev, ...m }));
      }
    } catch {}
  };

  // Build "Faculty i (Name : Rating)" columns dynamically for the table
  const facultyPairsPerItem = useMemo(() => {
    return items.map((r) => {
      const fr = r?.faculty_ratings && typeof r.faculty_ratings === "object" ? r.faculty_ratings : {};
      return Object.entries(fr).map(([fid, score]) => {
        const name = facultyMap[Number(fid)] ?? `#${fid}`;
        return `${name} : ${score}`;
      });
    });
  }, [items, facultyMap]);

  const maxFacultyCols = useMemo(
    () => facultyPairsPerItem.reduce((m, arr) => Math.max(m, arr.length), 0),
    [facultyPairsPerItem]
  );

  // ===== CSV export =====
  const exportCSV = () => {
    const baseHeaders = [
      "ID","Created At","Name","Email","Contact","Branch","Course","Batch",
      "Faculty Remarks","Coordinator Rating","Coordinator Remarks",
      "Mentor Rating","Mentor Remarks","Study Materials Rating",
      "Campus Facilities Rating","Overall Service Rating",
      "Best Experience","Improvements",
    ];
    const facultyHeaders = Array.from({ length: maxFacultyCols }, (_, i) => `Faculty ${i + 1} (Name : Rating)`);
    const headers = [...baseHeaders, ...facultyHeaders];

    const rows = items.map((r, idx) => {
      const base = [
        r.id ?? "",
        fmtDateTime(r.created_at),
        r.name ?? "",
        r.email ?? "",
        r.contact ?? "",
        r.branch_name ?? findName(branches, r.branch),
        r.course_name ?? findName(courses, r.course),
        r.batch_name ?? findName(batches, r.batch),
        r.faculty_remarks ?? "",
        r.coordinator_rating ?? "",
        r.coordinator_remarks ?? "",
        r.mentor_rating ?? "",
        r.mentor_remarks ?? "",
        r.study_materials_rating ?? "",
        r.campus_facilities_rating ?? "",
        r.overall_service_rating ?? "",
        r.best_experience ?? "",
        r.improvements ?? "",
      ];
      const pairs = facultyPairsPerItem[idx] || [];
      const paddedPairs = pairs.concat(Array(Math.max(0, maxFacultyCols - pairs.length)).fill(""));
      return [...base, ...paddedPairs];
    });

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((v) => {
            const s = String(v ?? "");
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "feedback_responses.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const findName = (arr, id) => {
    if (!id && id !== 0) return "";
    const n = Number(id);
    const it = arr.find((x) => Number(x.id) === n);
    return it ? it.name : (id ?? "");
  };

  const resetFilters = () => {
    setBranchId("");
    setCourseId("");
    setBatchId("");
    setFromDate(""); // NEW
    setToDate("");   // NEW
  };

  // selection helpers
  const onToggleOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleIds = useMemo(() => items.map((r) => r.id), [items]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const anySelected = selectedIds.size > 0;

  const onToggleAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  // Keep selection in sync when items change (drop ids no longer visible)
  useEffect(() => {
    setSelectedIds((prev) => {
      const next = new Set();
      const setVisible = new Set(visibleIds);
      prev.forEach((id) => { if (setVisible.has(id)) next.add(id); });
      return next;
    });
  }, [visibleIds]);

  // delete selected
  const deleteSelected = async () => {
    if (!anySelected || deleting) return;
    const count = selectedIds.size;
    const ok = window.confirm(`Delete ${count} selected response${count > 1 ? "s" : ""}? This cannot be undone.`);
    if (!ok) return;

    setDeleting(true);
    setErr("");
    const ids = Array.from(selectedIds);
    const failed = [];

    // Optimistic removal
    setItems((prev) => prev.filter((r) => !selectedIds.has(r.id)));

    try {
      for (const id of ids) {
        try {
          const res = await authedFetch(`/feedback-responses/${id}/`, { method: "DELETE" });
          if (!res.ok) failed.push(id);
        } catch {
          failed.push(id);
        }
      }
    } finally {
      setDeleting(false);
      setSelectedIds(new Set());
      if (failed.length) {
        setErr(`Failed to delete ${failed.length} item(s): ${failed.join(", ")}`);
      }
    }
  };

  return (
    <div style={{ padding: 24, background: "radial-gradient(1200px 600px at 10% -10%, #e0f2fe 0%, transparent 60%), radial-gradient(900px 500px at 110% 10%, #ede9fe 0%, transparent 55%)" }}>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            :root {
              --ink:#0b1440; --muted:#475569;
              --line:rgba(2,6,23,.10); --line-strong:rgba(2,6,23,.16);
              --bg-head:#f7faff; --glass:rgba(255,255,255,.72);
            }
            .fx-h1{
              margin:0 0 14px;
              font:800 38px/1.15 Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial;
              letter-spacing:-.02em;
              background:linear-gradient(90deg,#0b0f2e 0%,#1d4ed8 40%,#0ea5e9 100%);
              -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent;
              text-shadow:0 1px 0 rgba(255,255,255,.35);
            }

            /* Glassy sticky toolbar */
            .fx-toolbar{
              position: sticky; top: 12px; z-index: 5;
              display:flex; flex-wrap:wrap; gap:14px; align-items:flex-end; margin:10px 0 18px;
              background: var(--glass);
              border:1px solid rgba(2,6,23,.08); border-radius:16px; padding:14px 16px;
              box-shadow:0 12px 30px rgba(2,6,23,.10);
              backdrop-filter: saturate(140%) blur(8px);
            }
            .fx-toolbar .group{ display:flex; flex-direction:column; gap:6px; }
            .fx-label{ font-size:12.5px; font-weight:800; color:#0f172a; opacity:.7; text-transform:uppercase; letter-spacing:.06em; }
            .fx-select, .fx-date{
               min-width:220px; padding:11px 12px; border-radius:12px; 
               border:1px solid #cbd5e1; background:#fff; outline:none; 
               color:#000; font-size:14px; padding-right:42px; /* room for calendar */
               appearance:auto; -webkit-appearance:auto; -moz-appearance:auto; /* calendar visible */
               transition:border-color .15s ease, box-shadow .15s ease, transform .08s ease;
            }
            /* ensure the native calendar icon is visible (Chromium/WebKit) */
            .fx-date::-webkit-calendar-picker-indicator{
              opacity:1; display:block; cursor:pointer;
            }

            .fx-select:hover,.fx-date:hover{ transform: translateY(-1px); }
            .fx-select:focus,.fx-date:focus{ border-color:#93c5fd; box-shadow:0 0 0 4px rgba(59,130,246,.18); }

            .fx-btn{ height:42px; padding:10px 16px; border-radius:12px; font-weight:800; border:0; cursor:pointer; font-size:14px; letter-spacing:.02em; }
            .fx-btn-secondary{ background:linear-gradient(90deg,#0284c7,#22d3ee); color:#fff; box-shadow:0 8px 20px rgba(2,132,199,.28); }
            .fx-btn-secondary:hover{ transform:translateY(-1px); }
            .fx-btn-danger{ background:linear-gradient(90deg,#ef4444,#f97316); color:#fff; box-shadow:0 8px 20px rgba(239,68,68,.25); }
            .fx-btn-danger:hover{ transform:translateY(-1px); }
            .fx-ghost{ background:#fff; color:#0f172a; border:1px solid var(--line); }
            .fx-ghost:hover{ transform:translateY(-1px); }

            .fx-wrap{ width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch; padding-bottom:10px; }

            .fx-card{
              background: var(--glass);
              border:1px solid rgba(2,6,23,.08);
              border-radius:16px;
              box-shadow:0 12px 30px rgba(2,6,23,.10);
              backdrop-filter: saturate(140%) blur(6px);
            }

            .fx-table{
              width:100%; min-width:1240px; border-collapse:separate; border-spacing:0; color:var(--ink); font-size:13.5px;
            }
            .fx-table th, .fx-table td{
              padding:12px 14px; vertical-align:top; line-height:1.35; white-space:nowrap; background-clip:padding-box;
              border-right:1px solid var(--line-strong);
            }
            .fx-table th:first-child, .fx-table td:first-child{ border-left:1px solid var(--line-strong); }
            .fx-table thead th{
              position:sticky; top:0; z-index:3; background:var(--bg-head);
              font-weight:800; letter-spacing:.12px; border-bottom:1px solid var(--line-strong);
            }
            .fx-table tbody tr{ background:#fff; transition: background-color .12s ease; }
            .fx-table tbody tr:nth-child(even){ background:#f9fbff; }
            .fx-table tbody tr:hover{ background:#eef4ff; }
            .fx-table .selected-row{ background: #e0f2fe !important; box-shadow: inset 0 0 0 9999px rgba(14,165,233,.08); }

            .td-wrap { white-space:pre-wrap; overflow-wrap:anywhere; }

            .sel-col { width: 46px; text-align:center; background:#fff; }
            .sel-info { margin-left:auto; display:flex; align-items:center; gap:10px; font-size:13px; color:#0f172a; }
            .divider { width:1px; height:22px; background:var(--line-strong); }
            .count-chip {
              background:linear-gradient(180deg,#eef2ff,#e2e8f0);
              color:#0f172a; border:1px solid #c7d2fe; padding:3px 10px; border-radius:999px; font-weight:800;
              box-shadow:0 3px 10px rgba(2,6,23,.08) inset;
            }
            input[type="checkbox"]{ width:16px; height:16px; }

            /* Top loading bar */
            .loadingbar{
              position: sticky; top: 0; height: 3px; width: 100%;
              background: linear-gradient(90deg, transparent, #60a5fa, #22d3ee, transparent);
              background-size: 200% 100%;
              animation: slidebar 1.2s linear infinite;
              z-index: 6; border-radius: 999px; opacity:.9; margin-bottom: 8px;
            }
            @keyframes slidebar { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
          `
        }}
      />

      <h1 className="fx-h1">Feedback Responses</h1>

      {/* Filters + actions */}
      <div className="fx-toolbar fx-card">
        <div className="group">
          <div className="fx-label">Branch</div>
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="fx-select">
            <option value="">All branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>

        <div className="group">
          <div className="fx-label">Course</div>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="fx-select">
            <option value="">All courses</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="group">
          <div className="fx-label">Batch</div>
          <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="fx-select">
            <option value="">All batches</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>

        {/* NEW: Date range filters */}
        <div className="group">
          <div className="fx-label">From Date</div>
          <input
            type="date"
            className="fx-date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div className="group">
          <div className="fx-label">To Date</div>
          <input
            type="date"
            className="fx-date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>

        <button onClick={resetFilters} className="fx-btn fx-ghost" style={{ marginLeft: 8 }}>
          Reset Filters
        </button>

        <div style={{ flexGrow: 1 }} />

        <div className="sel-info">
          <span className="count-chip">{selectedIds.size}</span>
          <span style={{ opacity:.65, fontWeight:700, letterSpacing:".03em" }}>selected</span>
          <div className="divider" />
          <button
            onClick={deleteSelected}
            className="fx-btn fx-btn-danger"
            disabled={!anySelected || deleting}
            title="Delete selected responses"
          >
            {deleting ? "Deleting..." : "Delete Selected"}
          </button>
          <div className="divider" />
          <button onClick={exportCSV} className="fx-btn fx-btn-secondary" disabled={loading} title="Export visible to CSV">
            Export CSV
          </button>
        </div>
      </div>

      {loading && <div className="loadingbar" />}

      {err && (
        <div className="fx-card" style={{
          marginBottom: 12, color: "#b91c1c", fontWeight: 700,
          padding: "10px 12px", borderRadius: 12, background: "rgba(254,242,242,.9)", border: "1px solid #fecaca"
        }}>
          {err}
        </div>
      )}

      <div className="fx-wrap fx-card">
        <table className="fx-table">
          <thead>
            <tr>
              {/* master checkbox */}
              <th className="sel-col">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={onToggleAllVisible}
                  aria-label="Select all"
                />
              </th>

              <th>Created</th><th>Name</th><th>Email</th><th>Contact</th>
              <th>Branch</th><th>Course</th><th>Batch</th>

              {/* Dynamic faculty columns */}
              {Array.from({ length: maxFacultyCols }).map((_, i) => (
                <th key={`fac-h-${i}`}>Faculty {i + 1} (Name : Rating)</th>
              ))}

              <th>Faculty Remarks</th>
              <th>Coord. Rating</th><th>Coord. Remarks</th>
              <th>Mentor Rating</th><th>Mentor Remarks</th>
              <th>Study Materials</th><th>Campus Facilities</th>
              <th>Overall</th><th>Best Experience</th><th>Improvements</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && !loading && (
              <tr><td colSpan={19 + maxFacultyCols} style={{ textAlign: "center", padding: 18 }}>No data</td></tr>
            )}
            {items.map((r, idx) => {
              const selected = selectedIds.has(r.id);
              return (
                <tr key={r.id} className={selected ? "selected-row" : ""}>
                  {/* row checkbox */}
                  <td className="sel-col">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onToggleOne(r.id)}
                      aria-label={`Select row ${r.id}`}
                    />
                  </td>

                  <td>{fmtDateTime(r.created_at)}</td>
                  <td>{r.name}</td>
                  <td>{r.email}</td>
                  <td>{r.contact}</td>
                  <td>{r.branch_name ?? findName(branches, r.branch)}</td>
                  <td>{r.course_name ?? findName(courses, r.course)}</td>
                  <td>{r.batch_name ?? findName(batches, r.batch)}</td>

                  {/* Dynamic faculty cells */}
                  {Array.from({ length: maxFacultyCols }).map((_, i) => (
                    <td key={`fac-c-${r.id}-${i}`}>{(facultyPairsPerItem[idx] && facultyPairsPerItem[idx][i]) || "—"}</td>
                  ))}

                  <td className="td-wrap">{r.faculty_remarks || "—"}</td>
                  <td>{r.coordinator_rating ?? "—"}</td>
                  <td className="td-wrap">{r.coordinator_remarks || "—"}</td>
                  <td>{r.mentor_rating ?? "—"}</td>
                  <td className="td-wrap">{r.mentor_remarks || "—"}</td>
                  <td>{r.study_materials_rating ?? "—"}</td>
                  <td>{r.campus_facilities_rating ?? "—"}</td>
                  <td><strong>{r.overall_service_rating ?? "—"}</strong></td>
                  <td className="td-wrap" style={{ maxWidth: 360 }}>{r.best_experience || "—"}</td>
                  <td className="td-wrap" style={{ maxWidth: 360 }}>{r.improvements || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// (Legacy inline styles kept for compatibility with other pages if imported)
const lbl = { fontSize: 14, fontWeight: 700, color: "#0f2a44", marginBottom: 6 };
const sel = { minWidth: 260, padding: "10px 12px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#fff" };
const btnSecondary = { background: "#0ea5e9", color: "#fff", border: 0, padding: "10px 16px", borderRadius: 10, fontWeight: 700, cursor: "pointer", height: 44 };
const btnTertiary = { background: "#64748b", color: "#fff", border: 0, padding: "10px 16px", borderRadius: 10, fontWeight: 700, cursor: "pointer", height: 44 };
const tbl = { width: "100%", borderCollapse: "separate", borderSpacing: 0 };

