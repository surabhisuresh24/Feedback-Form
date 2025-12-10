// frontend/src/subadmin/pages/Faculty.jsx
import React, { useEffect, useMemo, useState } from "react";
import { authFetch } from "../api";

export default function Faculty() {
  const [rows, setRows] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // form
  const [id, setId] = useState(null);
  const [name, setName] = useState("");
  const [batchId, setBatchId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setId(null); setName(""); setBatchId(""); setError("");
  };

  const load = async () => {
    setLoading(true);
    const [rB, rF] = await Promise.all([
      authFetch(`/subadmin/batches/`),
      authFetch(`/subadmin/faculty/`),
    ]);
    setBatches(await rB.json());
    setRows(await rF.json());
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const batchById = useMemo(() => {
    const m = new Map();
    batches.forEach(b => m.set(String(b.id), b));
    return m;
  }, [batches]);

  const onEdit = (r) => {
    setId(r.id);
    setName(r.name || "");
    setBatchId(r.batch ? String(r.batch) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onDelete = async (r) => {
    if (!window.confirm(`Delete faculty "${r.name}"?`)) return;
    const res = await authFetch(`/subadmin/faculty/${r.id}/`, { method: "DELETE" });
    if (res.ok) {
      setRows(prev => prev.filter(x => x.id !== r.id));
      if (id === r.id) resetForm();
    } else {
      alert((await res.text()) || "Delete failed");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) return setError("Name is required");
    if (!batchId) return setError("Choose a batch");

    // prevent duplicate by (name, batch)
    const exists = rows.some(
      r =>
        String(r.batch || "") === String(batchId) &&
        (r.name || "").trim().toLowerCase() === name.trim().toLowerCase() &&
        r.id !== id
    );
    if (exists) return setError("Faculty name already exists for this batch.");

    setSaving(true);
    try {
      const body = JSON.stringify({
        name: name.trim(),
        batch: Number(batchId),
        // no course field needed; backend can derive branch from batch
      });
      const url = id ? `/subadmin/faculty/${id}/` : `/subadmin/faculty/`;
      const method = id ? "PUT" : "POST";
      const res = await authFetch(url, { method, body });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.detail || data?.name || "Save failed";
        throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
      }
      await load();
      resetForm();
    } catch (e2) {
      setError(e2.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const humanBatch = (bid) => {
    const b = batchById.get(String(bid));
    if (!b) return "-";
    return `${b.name}${b.year ? ` (${b.year})` : ""}`;
  };

  return (
    <div>
      <h2>Faculty</h2>

      <form onSubmit={submit} style={s.form}>
        <label style={s.label}>Name</label>
        <input value={name} onChange={e => setName(e.target.value)} style={s.input} />

        <label style={s.label}>Batch</label>
        <select value={batchId} onChange={e => setBatchId(e.target.value)} style={s.input}>
          <option value="">-- choose --</option>
          {batches.map(b => (
            <option key={b.id} value={b.id}>
              {b.name}{b.year ? ` (${b.year})` : ""}
            </option>
          ))}
        </select>

        {error && <div style={s.error}>{error}</div>}

        <div style={{ marginTop: 10 }}>
          <button type="submit" disabled={saving || !name.trim() || !batchId} style={s.btn}>
            {saving ? "Saving..." : id ? "Update" : "Save"}
          </button>
          {id && <button type="button" onClick={resetForm} style={s.btnLight}>Cancel</button>}
        </div>
      </form>

      <div style={s.listCard}>
        {loading ? "Loading…" : rows.length ? (
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>id</th>
                <th style={s.th}>name</th>
                <th style={s.th}>batch</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td style={s.td}>{r.id}</td>
                  <td style={s.td}>{r.name}</td>
                  <td style={s.td}>{humanBatch(r.batch)}</td>
                  <td style={s.tdRight}>
                    <button onClick={() => onEdit(r)} style={s.smallBtn}>Edit</button>
                    <button onClick={() => onDelete(r)} style={s.smallBtnDanger}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div>No faculty yet.</div>}
      </div>
    </div>
  );
}

const s = {
  form:{background:"#fff",padding:16,borderRadius:12,boxShadow:"0 6px 16px rgba(0,0,0,.06)",maxWidth:620},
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
