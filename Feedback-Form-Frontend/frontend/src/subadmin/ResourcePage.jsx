import React, { useEffect, useState } from "react";
import { authFetch } from "./api";

export default function ResourcePage({ title, resource, columns, form }) {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState({});
  const [lookups, setLookups] = useState({});
  const [msg, setMsg] = useState("");

  const load = async () => {
    const r = await authFetch(`/subadmin/${resource}/`);
    const data = await r.json();
    setRows(Array.isArray(data) ? data : data.results || []);
  };

  const loadLookups = async () => {
    const entries = await Promise.all((form || []).filter(f=>f.type==="select"||f.type==="multiselect")
      .map(async f => {
        const r = await authFetch(`/subadmin/${f.optionsResource}/`);
        const data = await r.json();
        const list = Array.isArray(data) ? data : data.results || [];
        return [f.name, list];
      }));
    setLookups(Object.fromEntries(entries));
  };

  useEffect(()=>{ load(); loadLookups(); }, []);

  const onChange = (name, val) => setDraft(d => ({...d, [name]: val}));

  const create = async (e) => {
    e.preventDefault();
    const payload = {...draft};
    // convert multi-select arrays to list of IDs if objects
    (form||[]).forEach(f=>{
      if (f.type==="multiselect" && Array.isArray(payload[f.name])) {
        payload[f.name] = payload[f.name].map(v => (typeof v==="object"? v.id : v));
      }
    });
    const r = await authFetch(`/subadmin/${resource}/`, { method:"POST", body: JSON.stringify(payload) });
    if (!r.ok) { setMsg("Failed to create"); return; }
    setDraft({}); setMsg("Saved!");
    load();
  };

  return (
    <div>
      <h2 style={{marginBottom:12}}>{title}</h2>

      {/* Create form */}
      {form && form.length>0 && (
        <form onSubmit={create} style={s.card}>
          {(form||[]).map(f=>{
            if (f.type==="select") {
              const opts = lookups[f.name] || [];
              return (
                <label key={f.name} style={s.label}>
                  {f.label}
                  <select style={s.input}
                    value={draft[f.name] || ""}
                    onChange={e=>onChange(f.name, Number(e.target.value)||"")}
                  >
                    <option value="">-- select --</option>
                    {opts.map(o=><option key={o.id} value={o.id}>{o[f.optionLabel||"name"]}</option>)}
                  </select>
                </label>
              );
            }
            if (f.type==="multiselect") {
              const opts = lookups[f.name] || [];
              const val = draft[f.name] || [];
              return (
                <label key={f.name} style={s.label}>
                  {f.label}
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:6}}>
                    {opts.map(o=>{
                      const checked = val.includes(o.id);
                      return (
                        <label key={o.id} style={{display:"flex",gap:6}}>
                          <input type="checkbox" checked={checked}
                            onChange={(e)=>{
                              const arr = new Set(val);
                              e.target.checked ? arr.add(o.id) : arr.delete(o.id);
                              onChange(f.name, Array.from(arr));
                            }}
                          />
                          {o[f.optionLabel||"name"]}
                        </label>
                      );
                    })}
                  </div>
                </label>
              );
            }
            return (
              <label key={f.name} style={s.label}>
                {f.label}
                <input
                  type={f.inputType || "text"}
                  value={draft[f.name] || ""}
                  onChange={e=>onChange(f.name, e.target.value)}
                  style={s.input}
                />
              </label>
            );
          })}
          <button type="submit" style={s.btn}>Save</button>
          {msg && <span style={{marginLeft:12,color:"#0b3a72"}}>{msg}</span>}
        </form>
      )}

      {/* List */}
      <div style={s.card}>
        <table style={s.table}>
          <thead>
            <tr>{columns.map(c=><th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.id}>
                {columns.map(c=><td key={c}>{renderCell(r,c)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const renderCell = (row, col) => {
  // dot path support: "branch.name"
  const parts = col.split(".");
  let v = row;
  for (const p of parts) v = v?.[p];
  if (Array.isArray(v)) return v.map(x => x.name ?? x).join(", ");
  return v ?? "";
};

const s = {
  card:{background:"#fff",padding:16,borderRadius:12,boxShadow:"0 6px 16px rgba(0,0,0,.06)",marginBottom:18},
  label:{display:"block",margin:"8px 0"},
  input:{width:"100%",padding:"9px 12px",border:"1px solid #d1d5db",borderRadius:8},
  btn:{marginTop:10,background:"#0b3a72",color:"#fff",border:"none",padding:"9px 12px",borderRadius:8,cursor:"pointer"},
  table:{width:"100%",borderCollapse:"collapse"},
};
