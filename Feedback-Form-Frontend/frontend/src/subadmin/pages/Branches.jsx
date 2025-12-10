// frontend/src/subadmin/pages/Branches.jsx
import React, { useEffect, useState } from "react";
import { authFetchJson } from "../api";

export default function Branches() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  // form
  const [id, setId] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setId(null);
    setName("");
    setError("");
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await authFetchJson(`/subadmin/branches/`);
      setRows(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onEdit = (row) => {
    setId(row.id);
    setName(row.name || "");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onDelete = async (row) => {
    if (!window.confirm(`Delete branch "${row.name}"?`)) return;
    await authFetchJson(`/subadmin/branches/${row.id}/`, { method: "DELETE" });
    setRows(prev => prev.filter(x => x.id !== row.id));
    if (id === row.id) resetForm();
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const nm = name.trim();
    if (!nm) return setError("Name is required");

    // client-side dup check on name (case-insensitive)
    const exists = rows.some(
      r => (r.name || "").trim().toLowerCase() === nm.toLowerCase() && r.id !== id
    );
    if (exists) return setError("Branch name already exists.");

    setSaving(true);
    try {
      const payload = { name: nm }; // code is not sent/used
      const url = id ? `/subadmin/branches/${id}/` : `/subadmin/branches/`;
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
      <h2>Branches</h2>

      <form onSubmit={submit} style={s.form}>
        <label style={s.label}>Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          style={s.input}
          placeholder="e.g. Commerce"
        />

        {error && <div style={s.error}>{error}</div>}

        <div style={{ marginTop: 10 }}>
          <button
            type="submit"
            disabled={saving || !name.trim()}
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
        {loading ? (
          <div>Loading…</div>
        ) : rows.length ? (
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>id</th>
                <th style={s.th}>name</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td style={s.td}>{r.id}</td>
                  <td style={s.td}>{r.name}</td>
                  <td style={s.tdRight}>
                    <button onClick={() => onEdit(r)} style={s.smallBtn}>Edit</button>
                    <button onClick={() => onDelete(r)} style={s.smallBtnDanger}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div>No branches yet.</div>
        )}
      </div>
    </div>
  );
}

const s = {
  form:{background:"#fff",padding:16,borderRadius:12,boxShadow:"0 6px 16px rgba(0,0,0,.06)",maxWidth:520},
  label:{display:"block",marginTop:10,marginBottom:6,color:"#374151"},
  input:{width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #d1d5db",outline:"none"},
  btn:{background:"#0b3a72",color:"#fff",border:"none",padding:"9px 14px",borderRadius:8,cursor:"pointer",marginRight:8},
  btnLight:{background:"#e5e7eb",color:"#111827",border:"none",padding:"9px 14px",borderRadius:8,cursor:"pointer"},
  error:{color:"#b91c1c",marginTop:8},
  listCard:{background:"#fff",padding:16,borderRadius:12,boxShadow:"0 6px 16px rgba(0,0,0,.06)",marginTop:12,maxWidth:760},
  table:{width:"100%",borderCollapse:"separate",borderSpacing:"0 6px"},
  th:{textAlign:"left",padding:"6px 8px",color:"#374151"},
  td:{padding:"8px 8px",background:"#f9fafb",borderRadius:6},
  tdRight:{padding:"8px 8px",background:"#f9fafb",borderRadius:6,textAlign:"right"},
  smallBtn:{marginRight:6,padding:"6px 10px",borderRadius:6,border:"none",background:"#eef2ff",color:"#1e3a8a",cursor:"pointer"},
  smallBtnDanger:{padding:"6px 10px",borderRadius:6,border:"none",background:"#fee2e2",color:"#991b1b",cursor:"pointer"},
};
