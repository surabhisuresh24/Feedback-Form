// frontend/src/App.jsx
import React, { useMemo, useState } from "react";

export default function App() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState({
    name: "",
    contact: "",
    email: "",
    // (kept for UI parity; not sent here)
    course: "",
    branch: "",
    rating: "",
    comments: "",
  });

  const onChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const clear = () => {
    setForm({
      name: "",
      contact: "",
      email: "",
      course: "",
      branch: "",
      rating: "",
      comments: "",
    });
    setMsg("");
  };

  const formValid = useMemo(
    () => form.name.trim() && form.contact.trim() && form.email.trim(),
    [form]
  );

  const submit = async (e) => {
    e?.preventDefault?.();
    if (!formValid || busy) {
      setMsg("Please fill all required fields.");
      return;
    }
    setBusy(true);
    setMsg("");

    try {
      // Save only locally; server POST happens on the final submit in /form
      localStorage.setItem(
        "feedback_basic",
        JSON.stringify({
          name: form.name.trim(),
          contact: form.contact.trim(),
          email: form.email.trim(),
        })
      );

      setMsg("Thank you! Your details were saved. Proceeding to the form…");
      clear();

      // Navigate to your multi-step page
      window.location.href = "/form";
    } catch (error) {
      console.error("Landing form error:", error);
      setMsg(error?.message || "Failed to proceed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={s.page}>
      <style>{`
        html, body, #root { height: 100%; margin: 0; padding: 0; width: 100%; max-width: 100%; overflow-x: hidden; }
        *, *::before, *::after { box-sizing: border-box; }
        img { max-width: 100%; height: auto; display: block; }
        input:focus, select:focus, textarea:focus { outline: 2px solid #3b82f6; outline-offset: 2px; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        
        @media (max-width: 900px) {
          #banner { flex-direction: column; gap: 12px; padding: 16px; }
          #promo { display: none; }
          #cardRow { flex-direction: column; margin-top: 0; border-radius: 12px; }
          #leftImage, #viewport { width: 100% !important; }
          #leftImage { border-radius: 12px 12px 0 0; }
          #viewport { min-height: 360px; padding-bottom: 16px; }
          .panel { padding: 16px; min-height: 360px; }
          h1 { font-size: 28px; }
          p { font-size: 15px; max-width: 100%; margin-top: 8px; }
          .formTitle { font-size: 20px; }
          .label { font-size: 13px; margin-bottom: 6px; }
          .input { font-size: 13px; padding: 10px 12px; border-radius: 8px; }
          .actions { flex-direction: column; gap: 12px; padding-top: 12px; }
          .clearBtn, .nextBtn { width: 100%; padding: 12px; font-size: 14px; border-radius: 8px; }
          .status { font-size: 13px; padding: 8px 12px; border-radius: 8px; margin: 12px auto 0; max-width: 100%; }
          .footer { font-size: 11px; padding: 12px 0; }
          .logo { height: 40px; }
          .brand { width: 100%; justify-content: center; }
        }
        @media (max-width: 600px) {
          .page { padding: 8px; }
          h1 { font-size: 24px; }
          .formTitle { fontSize: 18px; }
          .label { font-size: 12px; }
          .input { font-size: 12px; padding: 8px 10px; }
          .clearBtn, .nextBtn { font-size: 13px; padding: 10px 12px; }
          .status { font-size: 12px; padding: 6px 10px; }
          .footer { font-size: 10px; }
          .logo { height: 36px; }
          .banner { padding: 12px 8px; }
          p { font-size: 14px; margin-top: 6px; }
          .cardRow { border-radius: 10px; }
          .leftImage { border-radius: 10px 10px 0 0; }
          .viewport { min-height: 320px; padding-bottom: 12px; }
          .panel { min-height: 320px; padding: 12px; }
        }
        @media (max-width: 400px) {
          .page { padding: 6px; }
          .logo { height: 32px; }
          .banner { padding: 10px 6px; gap: 8px; }
          h1 { font-size: 22px; }
          p { font-size: 13px; margin-top: 4px; }
          .formTitle { font-size: 16px; }
          .label { font-size: 11px; margin-bottom: 4px; }
          .input { font-size: 11px; padding: 6px 8px; }
          .clearBtn, .nextBtn { font-size: 12px; padding: 8px 10px; }
          .status { font-size: 11px; padding: 6px 8px; }
          .footer { font-size: 9px; padding: 8px 0; }
          .cardRow { border-radius: 8px; }
          .leftImage { border-radius: 8px 8px 0 0; }
          .viewport { min-height: 280px; padding-bottom: 10px; }
          .panel { min-height: 280px; padding: 10px; }
        }

        /* --------- FORCE BLACK TEXT IN DARK MODE (and keep light input bg) --------- */
        @media (prefers-color-scheme: dark) {
          input[type="text"],
          input[type="email"],
          input[type="tel"],
          input:not([type]),
          textarea,
          select,
          [contenteditable="true"] {
            color: #111827 !important;
            caret-color: #111827 !important;
            background: #f9fafb !important;
            border-color: #d1d5db !important;
          }
          ::placeholder { color: #6b7280 !important; }

          input:-webkit-autofill,
          textarea:-webkit-autofill,
          select:-webkit-autofill {
            -webkit-text-fill-color: #111827 !important;
            box-shadow: 0 0 0 1000px #f9fafb inset !important;
          }
        }
      `}</style>

      <div style={s.brand}>
        <img src="/BLUE.png" alt="Lakshya logo" style={s.logo} />
      </div>

      <div id="banner" style={s.banner}>
        <div style={{ maxWidth: 600, animation: "fadeIn 0.8s ease-out" }}>
          <h1 style={s.h1}>We Value Your Experience</h1>
          <p style={s.p}>
            Your feedback helps us refine, improve, and innovate for a brighter academic future.
          </p>
        </div>
        <img id="promo" src="/lal-mamitha.png" alt="promo" style={s.promo} />
      </div>

      <div id="cardRow" style={s.cardRow}>
        <img id="leftImage" src="/feedback.png" alt="student life" style={s.leftImage} />
        <div id="viewport" style={s.viewport}>
          <div style={s.panel} className="panel">
            <h2 style={s.formTitle} className="formTitle">Tell Us About Yourself</h2>
            <form onSubmit={submit} style={{ ...s.form, animation: "fadeIn 0.6s ease-out" }}>
              <label style={s.label} className="label">
                Name of the Student<span style={s.required}>*</span>
                <input
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={onChange}
                  required
                  style={s.input}
                  placeholder="Enter your full name"
                  aria-required="true"
                />
              </label>

              <label style={s.label} className="label">
                Contact Number<span style={s.required}>*</span>
                <input
                  name="contact"
                  type="tel"
                  inputMode="numeric"
                  value={form.contact}
                  onChange={onChange}
                  required
                  style={s.input}
                  placeholder="Enter your contact number"
                  aria-required="true"
                />
              </label>

              <label style={s.label} className="label">
                Email ID<span style={s.required}>*</span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  required
                  style={s.input}
                  placeholder="Enter your email"
                  aria-required="true"
                />
              </label>

              <div style={s.actions} className="actions">
                <button
                  type="button"
                  onClick={clear}
                  style={s.clearBtn}
                  className="clearBtn"
                  aria-label="Clear form"
                >
                  Clear Form
                </button>
                <button
                  type="submit"
                  disabled={!formValid || busy}
                  style={{ ...s.nextBtn, visibility: "visible", opacity: 1 }}
                  className="nextBtn"
                  aria-label="Submit feedback"
                >
                  {busy ? "Submitting…" : "Next →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {msg && <div style={s.status} className="status">{msg}</div>}
      <footer style={s.footer} className="footer">
        © {new Date().getFullYear()} Lakshya Institute of Commerce. All rights reserved.
      </footer>
    </div>
  );
}

const s = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(180deg, #f9fbfc 0%, #eef2f7 100%)",
    padding: "5px 2px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 0,
    width: "100%",
    maxWidth: "100%",
    overflowX: "hidden",
    fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
  },
  brand: {
    width: "min(1200px, 100%)",
    display: "flex",
    alignItems: "center",
    margin: "0",
  },
  logo: {
    height: 60,
    objectFit: "contain",
    transition: "transform 0.3s ease",
  },
  banner: {
    width: "min(1200px, 100%)",
    background: "transparent",
    color: "#1e3a8a",
    borderRadius: 0,
    boxShadow: "none",
    padding: "15px 10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: -10,
    animation: "fadeIn 1s ease-out",
    border: "none",
    marginBottom: 0,
  },
  h1: {
    fontSize: 44,
    lineHeight: 1.2,
    margin: 0,
    fontWeight: 800,
    letterSpacing: "-0.03em",
    whiteSpace: "normal",
  },
  p: {
    color: "#374151",
    marginTop: 6,
    maxWidth: 500,
    fontSize: 18,
    lineHeight: 1.5,
    fontWeight: 400,
  },
  promo: {
    width: "min(400px, 50vw)",
    height: "auto",
    objectFit: "contain",
    borderRadius: 0,
    boxShadow: "none",
  },
  cardRow: {
    width: "min(1200px, 100%)",
    background: "#fff",
    borderRadius: 20,
    overflow: "visible",
    boxShadow: "0 12px 36px rgba(0,0,0,0.08)",
    display: "flex",
    alignItems: "stretch",
    marginTop: -15,
  },
  leftImage: {
    width: "50%",
    maxWidth: "100%",
    objectFit: "cover",
    display: "block",
    transition: "opacity 0.3s ease",
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
  },
  viewport: {
    width: "50%",
    position: "relative",
    overflow: "visible",
    background: "linear-gradient(90deg, #f8fafc 0%, #ffffff 100%)",
    maxWidth: "100%",
    minHeight: "450px",
    paddingBottom: "10px",
    display: "flex",
    flexDirection: "column",
  },
  panel: {
    width: "100%",
    padding: "20px 20px 40px 20px",
    minHeight: "450px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  formTitle: {
    margin: 0,
    color: "#1e3a8a",
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: "-0.025em",
  },
  form: {
    marginTop: 15,
    display: "flex",
    flexDirection: "column",
    gap: 12,
    flexGrow: 1,
  },
  label: {
    display: "block",
    fontSize: 14,
    fontWeight: 500,
    color: "#1f2937",
    marginBottom: 4,
  },
  required: {
    color: "#ef4444",
    marginLeft: 6,
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #d1d5db",
    background: "#f9fafb",
    fontSize: 15,
  },
  actions: {
    marginTop: "auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    borderTop: "1px solid #e5e7eb",
  },
  clearBtn: {
    background: "transparent",
    color: "#1e40af",
    border: "1px solid #1e40af",
    padding: "10px 24px",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: 16,
    fontWeight: 500,
    transition: "background 0.3s ease",
  },
  nextBtn: {
    background: "linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)",
    color: "#fff",
    border: "none",
    padding: "10px 24px",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: 16,
    fontWeight: 600,
    boxShadow: "0 6px 18px rgba(37,99,235,0.4)",
    transition: "opacity 0.3s ease",
  },
  status: {
    marginTop: 10,
    color: "#1e40af",
    fontSize: 15,
    fontWeight: 500,
    textAlign: "center",
    padding: "8px 16px",
    background: "rgba(59,130,246,0.1)",
    borderRadius: 10,
  },
  footer: {
    marginTop: 15,
    width: "min(1200px, 100%)",
    textAlign: "center",
    color: "#6b7280",
    fontSize: 13,
    padding: "10px 0",
    fontWeight: 400,
  },
};

