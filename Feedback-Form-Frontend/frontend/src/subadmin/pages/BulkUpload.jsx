// frontend/src/subadmin/pages/BulkUpload.jsx
import React, { useState } from "react";
import { authFetchJson, downloadBlob } from "../api";

export default function BulkUpload() {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const downloadTemplate = async () => {
    setError("");
    try {
      await downloadBlob(`/subadmin/bulk-upload/template/`, "bulk_template.xlsx");
    } catch (e) {
      console.error(e);
      setError("Failed to download template");
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!file) {
      setError("Please choose an .xlsx file");
      return;
    }

    const fd = new FormData();
    fd.append("file", file);

    setBusy(true);
    try {
      const data = await authFetchJson(`/subadmin/bulk-upload/`, {
        method: "POST",
        body: fd, // IMPORTANT: FormData so no JSON content-type is set
      });
      setResult(data);
      setFile(null);
      e.target.reset(); // clear file input element
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2>Bulk Upload</h2>
      <p>
        Upload one <b>.xlsx</b> with sheets: <code>Branches</code>, <code>Courses</code>,{" "}
        <code>Batches</code>, <code>Faculty</code>.
      </p>
      <button onClick={downloadTemplate} style={s.btnLight} disabled={busy}>
        Download Template
      </button>

      <form onSubmit={onSubmit} style={s.card}>
        <label style={s.label}>
          File (.xlsx)
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => {
              setError("");
              setFile(e.target.files?.[0] || null);
            }}
            disabled={busy}
          />
        </label>

        <button type="submit" disabled={busy || !file} style={s.btn}>
          {busy ? "Uploading..." : "Upload"}
        </button>

        {error && <div style={s.error}>{error}</div>}
      </form>

      {result && (
        <div style={s.card}>
          <h3>Result</h3>
          <Section title="Branches" data={result.branches} />
          <Section title="Courses" data={result.courses} />
          <Section title="Batches" data={result.batches} />
          <Section title="Faculty" data={result.faculty} />
        </div>
      )}
    </div>
  );
}

const Section = ({ title, data }) => (
  <div style={{ marginTop: 12 }}>
    <h4 style={{ margin: "6px 0" }}>{title}</h4>
    <div>
      Created: <b>{data?.created ?? 0}</b>
    </div>
    {data?.rejected?.length ? (
      <details style={{ marginTop: 6 }}>
        <summary>Rejected ({data.rejected.length})</summary>
        <ul>
          {data.rejected.map((r, i) => (
            <li key={i}>
              Row {r.row}: {r.reason}
            </li>
          ))}
        </ul>
      </details>
    ) : (
      <div>No rejections.</div>
    )}
  </div>
);

const s = {
  card: {
    background: "#fff",
    padding: 16,
    borderRadius: 12,
    boxShadow: "0 6px 16px rgba(0,0,0,.06)",
    marginTop: 12,
  },
  label: { display: "block", margin: "8px 0" },
  btn: {
    marginTop: 10,
    background: "#0b3a72",
    color: "#fff",
    border: "none",
    padding: "9px 12px",
    borderRadius: 8,
    cursor: "pointer",
  },
  btnLight: {
    marginBottom: 10,
    background: "#e2e8f0",
    color: "#0b3a72",
    border: "none",
    padding: "8px 12px",
    borderRadius: 8,
    cursor: "pointer",
  },
  error: { color: "#b91c1c", marginTop: 8 },
};
