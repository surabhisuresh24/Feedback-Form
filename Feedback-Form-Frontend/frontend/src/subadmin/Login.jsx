import React, { useState, useEffect } from "react";
import { login } from "./api";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [error, setError] = useState("");
  const nav = useNavigate();

  useEffect(() => {
    // Ensure black text and placeholder are applied even in dark mode browsers
    const style = document.createElement("style");
    style.innerHTML = `
      input {
        color: #000 !important;
        background: linear-gradient(180deg, #ffffff, #f9fafb) !important;
      }
      input::placeholder {
        color: #555 !important;
      }
    `;
    document.head.appendChild(style);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(username, password);
      nav("/sub-admin");
    } catch (err) {
      setError(err.message || "Invalid credentials");
    }
  };

  return (
    <div style={s.wrap}>
      <form onSubmit={submit} style={s.card}>
        <h2 style={s.title}>Sub-Admin Login</h2>
        <input
          placeholder="Username"
          value={username}
          onChange={(e) => setU(e.target.value)}
          style={s.input}
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setP(e.target.value)}
          style={s.input}
        />
        {error && <div style={s.error}>{error}</div>}
        <button type="submit" style={s.btn}>
          Sign in
        </button>
      </form>
    </div>
  );
}

const s = {
  wrap: {
    position: "fixed",
    inset: 0,
    width: "100vw",
    height: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "radial-gradient(1000px 600px at 20% 10%, #1d2b6b 0%, rgba(13,20,64,0.7) 40%, #0b1440 75%)",
  },
  card: {
    background: "#fff",
    padding: 28,
    borderRadius: 12,
    width: "90%",
    maxWidth: 360,
    display: "flex",
    flexDirection: "column",
    border: "1px solid rgba(17,24,39,0.06)",
    boxShadow: "0 10px 20px rgba(0,0,0,0.12)",
  },
  title: {
    marginBottom: 16,
    textAlign: "center",
    color: "#111827",
  },
  input: {
    padding: "12px 14px",
    margin: "8px 0",
    borderRadius: 10,
    border: "1px solid #d1d5db",
    outline: "none",
    background: "linear-gradient(180deg,#ffffff,#f9fafb)",
    boxShadow: "inset 0 1px 2px rgba(0,0,0,0.04)",
    color: "#000", // ✅ enforced black text
    fontSize: 15,
  },
  btn: {
    marginTop: 10,
    background: "linear-gradient(135deg,#0b3a72 0%,#2563eb 100%)",
    color: "#fff",
    border: "none",
    padding: "12px 16px",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: 600,
    boxShadow: "0 8px 16px rgba(37,99,235,0.25)",
  },
  error: {
    color: "#b91c1c",
    marginTop: 8,
    fontSize: 14,
    textAlign: "center",
  },
};

