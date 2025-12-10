// frontend/src/subadmin/pages/Batches.jsx
import React, { useEffect, useMemo, useState } from "react";
import { authFetchJson } from "../api";

export default function Batches() {
  const [rows, setRows] = useState([]);
  const [branches, setBranches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // form
  const [id, setId] = useState(null);
  const [name, setName] = useState("");
  const [branchId, setBranchId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setId(null);
    setName("");
    setBranchId("");
    setCourseId("");
    setError("");
  };

  const load = async () => {
    setLoading(true);
    try {
      const [b, c, ba] = await Promise.all([
        authFetchJson(`/subadmin/branches/`),
        authFetchJson(`/subadmin/courses/`),   // all courses (some may be global: branch=null)
        authFetchJson(`/subadmin/batches/`),
      ]);
      setBranches(b || []);
      setCourses(c || []);
      setRows(ba || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const branchesById = useMemo(() => {
    const m = new Map();
    branches.forEach(b => m.set(String(b.id), b));
    return m;
  }, [branches]);

  const coursesById = useMemo(() => {
    const m = new Map();
    courses.forEach(c => m.set(String(c.id), c));
    return m;
  }, [courses]);

  // ✅ Show courses assigned to the chosen branch OR global courses (branch == null)
  const coursesForBranch = useMemo(
    () => courses.filter(c =>
      c.branch == null || String(c.branch) === String(branchId)
    ),
    [courses, branchId]
  );

  const onEdit = (r) => {
    setId(r.id);
    setName(r.name || "");
    setBranchId(String(r.branch || ""));
    setCourseId(String(r.course || ""));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onDelete = async (r) => {
    if (!window.confirm(`Delete batch "${r.name}"?`)) return;
    await authFetchJson(`/subadmin/batches/${r.id}/`, { method: "DELETE" });
    setRows(prev => prev.filter(x => x.id !== r.id));
    if (id === r.id) resetForm();
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const nm = name.trim();
    if (!nm) return setError("Name is required");
    if (!branchId) return setError("Choose a branch");
    if (!courseId) return setError("Choose a course");

    const exists = rows.some(
      r =>
        String(r.branch) === String(branchId) &&
        String(r.course) === String(courseId) &&
        (r.name || "").trim().toLowerCase() === nm.toLowerCase() &&
        r.id !== id
    );
    if (exists) return setError("Batch name already exists for this course & branch.");

    setSaving(true);
    try {
      const payload = {
        name: nm,
        year: null,
        branch: Number(branchId),
        course: Number(courseId),
      };

      const url = id ? `/subadmin/batches/${id}/` : `/subadmin/batches/`;
      const method = id ? "PUT" : "POST";
      await authFetchJson(url, { method, body: JSON.stringify(payload) });

      await load();
      resetForm();
    } catch (e2) {
      setError(e2.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2>Batches</h2>

      <form onSubmit={submit} style={s.form}>
        <label style={s.label}>Branch</label>
        <select
          value={branchId}
          onChange={(e) => { setBranchId(e.target.value); setCourseId(""); }}
          style={s.input}
        >
          <option value="">-- choose --</option>
          {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>

        <label style={s.label}>Course</label>
        <select
          value={courseId}
          onChange={e => setCourseId(e.target.value)}
          style={s.input}
          disabled={!branchId}
        >
          <option value="">-- choose --</option>
          {coursesForBranch.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <label style={s.label}>Batch Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          style={s.input}
          placeholder="e.g. BCom - A"
        />

        {error && <div style={s.error}>{error}</div>}

        <div style={{ marginTop: 10 }}>
          <button
            type="submit"
            disabled={saving || !name.trim() || !branchId || !courseId}
            style={s.btn}
          >
            {saving ? "Saving..." : id ? "Update" : "Save"}
          </button>
          {id && (
            <button type="button" onClick={resetForm} style={s.btnLight}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div style={s.listCard}>
        {loading ? "Loading…" : rows.length ? (
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>id</th>
                <th style={s.th}>name</th>
                <th style={s.th}>branch</th>
                <th style={s.th}>course</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const b = branchesById.get(String(r.branch));
                const c = coursesById.get(String(r.course));
                return (
                  <tr key={r.id}>
                    <td style={s.td}>{r.id}</td>
                    <td style={s.td}>{r.name}</td>
                    <td style={s.td}>{b?.name || "-"}</td>
                    <td style={s.td}>{c?.name || "-"}</td>
                    <td style={s.tdRight}>
                      <button onClick={() => onEdit(r)} style={s.smallBtn}>Edit</button>
                      <button onClick={() => onDelete(r)} style={s.smallBtnDanger}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <div>No batches yet.</div>}
      </div>
    </div>
  );
}

const s = {
  form:{background:"#fff",padding:16,borderRadius:12,boxShadow:"0 6px 16px rgba(0,0,0,.06)",maxWidth:520},
  label:{display:"block",marginTop:10,marginBottom:6,color:"#374151"},
  input:{width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #d1d5db"},
  btn:{marginTop:10,background:"#0b3a72",color:"#fff",border:"none",padding:"9px 14px",borderRadius:8,cursor:"pointer",marginRight:8},
  btnLight:{marginTop:10,background:"#e5e7eb",color:"#111827",border:"none",padding:"9px 14px",borderRadius:8,cursor:"pointer"},
  error:{color:"#b91c1c",marginTop:8},
  listCard:{background:"#fff",padding:16,borderRadius:12,boxShadow:"0 6px 16px rgba(0,0,0,.06)",marginTop:12,maxWidth:900},
  table:{width:"100%",borderCollapse:"separate",borderSpacing:"0 6px"},
  th:{textAlign:"left",padding:"6px 8px",color:"#374151"},
  td:{padding:"8px 8px",background:"#f9fafb",borderRadius:6},
  tdRight:{padding:"8px 8px",background:"#f9fafb",borderRadius:6,textAlign:"right"},
  smallBtn:{marginRight:6,padding:"6px 10px",borderRadius:6,border:"none",background:"#eef2ff",color:"#1e3a8a",cursor:"pointer"},
  smallBtnDanger:{padding:"6px 10px",borderRadius:6,border:"none",background:"#fee2e2",color:"#991b1b",cursor:"pointer"},
};
