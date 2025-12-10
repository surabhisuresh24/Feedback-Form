// import React, { useState } from "react";
// import axios from "axios";
// const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// export default function HomePage() {
//   const [form, setForm] = useState({ name: "", contact: "", email: "" });
//   const [busy, setBusy] = useState(false);
//   const [msg, setMsg] = useState("");

//   const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
//   const clear = () => { setForm({ name: "", contact: "", email: "" }); setMsg(""); };

//   const submit = async (e) => {
//     e.preventDefault();
//     setBusy(true); setMsg("");
//     try {
//       await axios.post(`${API}/feedback/`, form);
//       setMsg("Thanks! Your feedback was submitted.");
//       clear();
//     } catch {
//       setMsg("Failed to submit. Please try again.");
//     } finally { setBusy(false); }
//   };

//   return (
//     <div style={s.page}>
//       {/* top banner (no header) */}
//       <div style={s.banner}>
//         <div style={{ maxWidth: 560 }}>
//           <h1 style={s.h1}>We Value <br/> Your Experience</h1>
//           <p style={s.p}>
//             Your feedback helps us refine, improve, and innovate for a brighter academic future.
//           </p>
//         </div>
//         <img
//           src="https://dummyimage.com/320x220/eeeeee/2a2a2a.png&text=Promo+Image"
//           alt="promo" style={s.promo}
//         />
//       </div>

//       {/* image + form card */}
//       <div style={s.cardRow}>
//         <img
//           src="https://dummyimage.com/520x360/cfd8dc/2a2a2a.png&text=Campus+Photo"
//           alt="students" style={s.leftImage}
//         />

//         <div style={s.formPane}>
//           <h2 style={s.formTitle}>Feedback Form</h2>
//           <form onSubmit={submit} style={{ marginTop: 16 }}>
//             <label style={s.label}>
//               Name of the Student<span style={{ color: "#e11d48" }}>*</span>
//               <input name="name" value={form.name} onChange={onChange} required style={s.input}/>
//             </label>

//             <label style={s.label}>
//               Contact Number<span style={{ color: "#e11d48" }}>*</span>
//               <input name="contact" value={form.contact} onChange={onChange} required style={s.input}/>
//             </label>

//             <label style={s.label}>
//               Email ID<span style={{ color: "#e11d48" }}>*</span>
//               <input type="email" name="email" value={form.email} onChange={onChange} required style={s.input}/>
//             </label>

//             <div style={s.actions}>
//               <button type="button" onClick={clear} style={s.clearBtn}>Clear form</button>
//               <button type="submit" disabled={busy} style={s.nextBtn}>
//                 {busy ? "Submitting..." : "Next"}
//               </button>
//             </div>
//             {msg && <div style={s.status}>{msg}</div>}
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// }

// const s = {
//   page:{minHeight:"100vh",background:"#e6f1f6",padding:"32px 16px",display:"flex",flexDirection:"column",alignItems:"center",gap:24},
//   banner:{width:"100%",maxWidth:1100,background:"#fff",borderRadius:16,boxShadow:"0 8px 20px rgba(0,0,0,.06)",padding:24,display:"flex",alignItems:"center",justifyContent:"space-between",gap:24},
//   h1:{fontSize:36,lineHeight:1.15,margin:0,color:"#0b3a72"},
//   p:{color:"#4b5563",marginTop:8},
//   promo:{width:320,height:220,objectFit:"cover",borderRadius:12},
//   cardRow:{width:"100%",maxWidth:900,display:"flex",background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 12px 24px rgba(0,0,0,.08)"},
//   leftImage:{width:"50%",objectFit:"cover"},
//   formPane:{width:"50%",padding:24,background:"linear-gradient(90deg,#fbfffb,#ffffff)"},
//   formTitle:{margin:0,color:"#0b3a72"},
//   label:{display:"block",fontSize:14,color:"#374151",marginTop:12},
//   input:{width:"100%",marginTop:6,padding:"10px 12px",borderRadius:8,border:"1px solid #d1d5db",outline:"none"},
//   actions:{marginTop:18,display:"flex",justifyContent:"space-between",alignItems:"center"},
//   clearBtn:{background:"transparent",color:"#1d4ed8",border:"none",cursor:"pointer",textDecoration:"underline"},
//   nextBtn:{background:"#2563eb",color:"#fff",border:"none",padding:"10px 18px",borderRadius:8,cursor:"pointer",boxShadow:"0 4px 10px rgba(37,99,235,.3)"},
//   status:{marginTop:12,color:"#2563eb",fontSize:14},
// };
