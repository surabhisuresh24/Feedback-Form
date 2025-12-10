// frontend/src/Form.jsx
import React, { useEffect, useMemo, useState } from "react";
import { publicFetch, publicPostJson } from "./subadmin/api"; // read + final post

const Form = () => {
  const [step, setStep] = useState(1);

  // 🔹 basics saved in App.jsx
  const basic = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("feedback_basic") || "{}"); }
    catch { return {}; }
  }, []);

  // If people hit /form directly, send them back
  useEffect(() => {
    if (!basic?.name || !basic?.contact || !basic?.email) {
      window.location.href = "/";
    }
  }, [basic]);

  // Step 1 (ids for branch, course, batch)
  const [form1, setForm1] = useState({ branch: "", course: "", batch: "" });

  // Dynamic options loaded from backend
  const [branches, setBranches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);

  // Loading flags (optional UX)
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingBatches, setLoadingBatches] = useState(false);

  // 🔹 Faculties mapped to the selected batch
  const [faculty, setFaculty] = useState([]);
  const [loadingFaculty, setLoadingFaculty] = useState(false);

  // Ratings for dynamic faculty (keyed by faculty id)
  const [facultyRatings, setFacultyRatings] = useState({});

  const [form2, setForm2] = useState({
    faculty1: "", faculty2: "", faculty3: "", faculty4: "", faculty5: ""
  });
  const [form3, setForm3] = useState({
    faculty6: "", faculty7: "", faculty8: "", faculty9: "", faculty10: "", remarks: ""
  });
  const [form4, setForm4] = useState({
    coordinatorRating: null, coordinatorRemarks: "", mentorRating: null, mentorRemarks: ""
  });
  const [form5, setForm5] = useState({
    studyMaterialsRating: null, campusFacilitiesRating: null, overallServiceRating: null
  });
  const [form6, setForm6] = useState({ bestExperience: "", improvements: "" });

  // (legacy) fixed keys — left intact, though dynamic ratings use `facultyRatings`
  const [ratings, setRatings] = useState({
    faculty1: null, faculty2: null, faculty3: null, faculty4: null, faculty5: null,
    faculty6: null, faculty7: null, faculty8: null, faculty9: null, faculty10: null
  });

  const [msg, setMsg] = useState("");
  const [showThankYou, setShowThankYou] = useState(false);

  // ---------- helpers ----------
  const numOrNull = (v) => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const mapValuesToNumber = (obj) => {
    const out = {};
    Object.entries(obj || {}).forEach(([k, v]) => {
      if (v === "" || v === null || v === undefined) return;
      const n = Number(v);
      if (Number.isFinite(n)) out[k] = n;
    });
    return out;
  };

  // ---------- load dynamic lists ----------
  useEffect(() => {
    (async () => {
      setLoadingBranches(true);
      try {
        const res = await publicFetch(`/public/branches/`);
        const data = await res.json();
        setBranches(Array.isArray(data) ? data : (data.results || []));
      } catch (e) {
        console.error("Failed to load branches", e);
      } finally {
        setLoadingBranches(false);
      }
    })();
  }, []);

  const loadCourses = async (branchId) => {
    if (!branchId) return;
    setLoadingCourses(true);
    try {
      const res = await publicFetch(`/public/courses/?branch=${branchId}`);
      const data = await res.json();
      setCourses(Array.isArray(data) ? data : (data.results || []));
    } catch (e) {
      console.error("Failed to load courses", e);
      setCourses([]);
    } finally {
      setLoadingCourses(false);
    }
  };

  const loadBatches = async (branchId, courseId) => {
    if (!branchId || !courseId) return;
    setLoadingBatches(true);
    try {
      const res = await publicFetch(`/public/batches/?branch=${branchId}&course=${courseId}`);
      const data = await res.json();
      setBatches(Array.isArray(data) ? data : (data.results || []));
    } catch (e) {
      console.error("Failed to load batches", e);
      setBatches([]);
    } finally {
      setLoadingBatches(false);
    }
  };

  // 🔹 Load faculty mapped to the selected batch
  const loadFaculty = async (batchId) => {
    if (!batchId) return;
    setLoadingFaculty(true);
    try {
      const res = await publicFetch(`/public/faculties/?batch=${batchId}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.results || []);
      setFaculty(list);
      // Reset ratings when faculty set changes
      const fresh = {};
      list.forEach((f) => { fresh[f.id] = null; });
      setFacultyRatings(fresh);
    } catch (e) {
      console.error("Failed to load faculty", e);
      setFaculty([]);
      setFacultyRatings({});
    } finally {
      setLoadingFaculty(false);
    }
  };

  // when branch changes → reset course+batch and fetch courses
  useEffect(() => {
    if (form1.branch) {
      loadCourses(form1.branch);
    }
    setForm1((f) => ({ ...f, course: "", batch: "" }));
    setCourses([]);
    setBatches([]);
    setFaculty([]); setFacultyRatings({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form1.branch]);

  // when course changes → reset batch and fetch batches
  useEffect(() => {
    if (form1.branch && form1.course) {
      loadBatches(form1.branch, form1.course);
    }
    setForm1((f) => ({ ...f, batch: "" }));
    setBatches([]);
    setFaculty([]); setFacultyRatings({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form1.course]);

  // when batch changes → load faculty for that batch
  useEffect(() => {
    if (form1.batch) loadFaculty(form1.batch);
    else { setFaculty([]); setFacultyRatings({}); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form1.batch]);

  // ---------- handlers ----------
  const onChange1 = (e) => {
    const { name, value } = e.target;
    setForm1((f) => ({ ...f, [name]: value }));
  };
  const onChange2 = (e) => setForm2((f) => ({ ...f, [e.target.name]: e.target.value }));
  const onChange3 = (e) => setForm3((f) => ({ ...f, [e.target.name]: e.target.value }));
  const onChange4 = (e) => setForm4((f) => ({ ...f, [e.target.name]: e.target.value }));
  const onChange5 = (e) => setForm5((f) => ({ ...f, [e.target.name]: e.target.value }));
  const onChange6 = (e) => setForm6((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onRatingChange = (field, value) => {
    // legacy, kept
    setRatings((r) => ({ ...r, [field]: value }));
    if (field in form4) setForm4((f) => ({ ...f, [field]: value }));
    if (field in form5) setForm5((f) => ({ ...f, [field]: value }));
  };

  // 🔹 rate a dynamic faculty (by id)
  const onFacultyRatingChange = (facultyId, rating) => {
    setFacultyRatings((prev) => ({ ...prev, [facultyId]: rating }));
  };

  // ---------- validation ----------
  const form1Valid = useMemo(
    () => String(form1.branch) && String(form1.course) && String(form1.batch),
    [form1]
  );

  // Split dynamic faculty into two chunks (match your 2-step layout)
  const facultyPage1 = useMemo(() => faculty.slice(0, 5), [faculty]);
  const facultyPage2 = useMemo(() => faculty.slice(5), [faculty]);

  const chunkRated = (chunk) => chunk.every((f) => facultyRatings[f.id] !== null && facultyRatings[f.id] !== undefined);

  // Step 2 & 3 validity now depend on dynamic faculty ratings
  const form2Valid = facultyPage1.length === 0 || chunkRated(facultyPage1);
  const form3Valid = facultyPage2.length === 0 || (chunkRated(facultyPage2) && form3.remarks.trim());

  const form4Valid =
    form4.coordinatorRating !== null &&
    form4.coordinatorRemarks.trim() &&
    form4.mentorRating !== null &&
    form4.mentorRemarks.trim();
  const form5Valid =
    form5.studyMaterialsRating !== null &&
    form5.campusFacilitiesRating !== null &&
    form5.overallServiceRating !== null;
  const form6Valid = form6.bestExperience.trim() && form6.improvements.trim();

  // ---------- step navigation ----------
  const submitStep1 = async (e) => {
    e.preventDefault();
    if (!form1Valid) return setMsg("Please fill all required fields.");
    setMsg("");
    // No server write here — just proceed
    setStep(2);
  };

  const submitStep2 = (e) => {
    e.preventDefault();
    if (!form2Valid) return setMsg("Please rate all listed faculty.");
    setMsg("");
    setStep(facultyPage2.length > 0 ? 3 : 4);
  };

  const submitStep3 = (e) => {
    e.preventDefault();
    if (!form3Valid) {
      if (!chunkRated(facultyPage2)) return setMsg("Please rate all listed faculty.");
      return setMsg("Please fill all required fields.");
    }
    setMsg("");
    setStep(4);
  };

  const submitStep4 = (e) => {
    e.preventDefault();
    if (!form4Valid) return setMsg("Please fill all required fields and provide ratings and remarks.");
    setMsg("");
    setStep(5);
  };

  const submitStep5 = (e) => {
    e.preventDefault();
    if (!form5Valid) return setMsg("Please fill all required fields and provide ratings.");
    setMsg("");
    setStep(6);
  };

  const submitStep6 = async (e) => {
    e.preventDefault();
    if (!form6Valid) return setMsg("Please fill all required fields.");
    setMsg("");

    try {
      // Final single POST with everything
      const payload = {
        // from landing page
        name: (basic.name || "").trim(),
        contact: (basic.contact || "").trim(),
        email: (basic.email || "").trim(),

        // step 1
        branch: Number(form1.branch) || null,
        course: Number(form1.course) || null,
        batch: Number(form1.batch) || null,

        // dynamic faculty ratings
        faculty_ratings: mapValuesToNumber(facultyRatings),
        faculty_remarks: form3.remarks || "",

        coordinator_rating: numOrNull(form4.coordinatorRating),
        coordinator_remarks: form4.coordinatorRemarks || "",
        mentor_rating: numOrNull(form4.mentorRating),
        mentor_remarks: form4.mentorRemarks || "",

        study_materials_rating: numOrNull(form5.studyMaterialsRating),
        campus_facilities_rating: numOrNull(form5.campusFacilitiesRating),
        overall_service_rating: numOrNull(form5.overallServiceRating),

        best_experience: form6.bestExperience || "",
        improvements: form6.improvements || "",
      };

      await publicPostJson(`/feedback-responses/`, payload);

      // Done!
      setShowThankYou(true);
      // Clean up basics after final submit
      localStorage.removeItem("feedback_basic");
    } catch (err) {
      console.error(err);
      setMsg("Failed to submit your feedback. Please try again.");
    }
  };

  const closeThankYou = () => { setShowThankYou(false); window.location.href = "/"; };
  const goBack = () => { setStep(step - 1); setMsg(""); };

  const clearForm = () => {
    setForm1({ branch: "", course: "", batch: "" });
    setForm2({ faculty1: "", faculty2: "", faculty3: "", faculty4: "", faculty5: "" });
    setForm3({ faculty6: "", faculty7: "", faculty8: "", faculty9: "", faculty10: "", remarks: "" });
    setForm4({ coordinatorRating: null, coordinatorRemarks: "", mentorRating: null, mentorRemarks: "" });
    setForm5({ studyMaterialsRating: null, campusFacilitiesRating: null, overallServiceRating: null });
    setForm6({ bestExperience: "", improvements: "" });
    setRatings({
      faculty1: null, faculty2: null, faculty3: null, faculty4: null, faculty5: null,
      faculty6: null, faculty7: null, faculty8: null, faculty9: null, faculty10: null
    });
    setCourses([]); setBatches([]);
    setFaculty([]); setFacultyRatings({});
    setMsg("");
  };

  return (
    <div className="page" style={s.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        @keyframes fadeIn { 
          from { opacity: 0; } 
          to { opacity: 1; } 
        }
        @keyframes slideInFromRight { 
          from { transform: translateX(100%); } 
          to { transform: translateX(0); } 
        }
        @media (max-width: 600px) {
          .form-container { padding: 15px; width: 90%; }
          .radio-group { flex-direction: column; gap: 8px; }
          .rating-group { flex-direction: row; gap: 8px; flex-wrap: nowrap; justify-content: space-between; }
          .faculty-scroll { max-height: 350px; }
          .form-title { font-size: 24px; }
          .label { font-size: 15px; }
          .input, .textarea { font-size: 15px; }
          .thank-you-popup { padding: 20px; max-width: 90%; }
        }

        .thank-you-popup {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: linear-gradient(135deg, #ffffff 0%, #e0e7ff 100%);
          padding: 32px;
          border-radius: 20px;
          text-align: center;
          z-index: 1000;
          max-width: 500px;
          width: 95%;
          animation: fadeIn 0.25s ease-out;
          will-change: opacity;
          backface-visibility: hidden;
        }
        .thank-you-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          z-index: 999;
          animation: fadeIn 0.1s ease-out;
          will-change: opacity;
          pointer-events: none;
        }
        .thank-you-overlay.active {
          pointer-events: auto;
        }
        .thank-you-close {
          background: linear-gradient(90deg, #1e40af 0%, #3b82f6 100%);
          color: #ffffff;
          border: none;
          padding: 12px 32px;
          border-radius: 10px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          margin-top: 20px;
          will-change: transform;
        }
        .thank-you-close:hover {
          transform: scale(1.05);
          box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
        }
      `}</style>

      <div className="form-container" style={s.formContainer}>
        {step === 1 && (
          <form onSubmit={submitStep1} style={{ ...s.form, animation: "fadeIn 0.8s ease-out" }}>
            <h2 className="form-title" style={s.formTitle}>Additional Information</h2>

            {/* Branch (dynamic radio list) */}
            <div style={s.questionWrapper}>
              <label className="label" style={s.label}>
                Branch<span style={s.required}>*</span>
              </label>
              <div className="radio-group" style={s.radioGroup}>
                {loadingBranches && <div style={s.loadingText}>Loading branches…</div>}
                {!loadingBranches && branches.length === 0 && (
                  <div style={s.loadingText}>No branches available.</div>
                )}
                {branches.map((b) => (
                  <label key={b.id} className="radio-label" style={s.radioLabel}>
                    <input
                      type="radio"
                      name="branch"
                      value={String(b.id)}
                      checked={String(form1.branch) === String(b.id)}
                      onChange={onChange1}
                      required
                      style={s.radio}
                    />
                    <span style={s.radioText}>{b.code ? `${b.code} — ${b.name}` : b.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Course (dropdown) */}
            <div style={s.questionWrapper}>
              <label className="label" style={s.label}>
                Course<span style={s.required}>*</span>
              </label>
              <select
                name="course"
                value={form1.course}
                onChange={onChange1}
                required
                className="input"
                style={s.input}
                disabled={!form1.branch || loadingCourses || courses.length === 0}
                aria-required="true"
              >
                <option value="" disabled>
                  {form1.branch
                    ? (loadingCourses ? "Loading courses…" : (courses.length ? "Select a course" : "No courses found"))
                    : "Pick a branch first"}
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Batch (dropdown) */}
            <div style={s.questionWrapper}>
              <label className="label" style={s.label}>
                Batch<span style={s.required}>*</span>
              </label>
              <select
                name="batch"
                value={form1.batch}
                onChange={onChange1}
                required
                className="input"
                style={s.input}
                disabled={!form1.course || loadingBatches || batches.length === 0}
                aria-required="true"
              >
                <option value="" disabled>
                  {form1.course
                    ? (loadingBatches ? "Loading batches…" : (batches.length ? "Select a batch" : "No batches found"))
                    : "Pick a course first"}
                </option>
                {batches.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={s.actions}>
              <button type="button" onClick={goBack} style={s.backBtn} aria-label="Go back" disabled>
                Back
              </button>
              <button
                type="submit"
                disabled={!form1Valid}
                style={{ ...s.submitBtn, ...(form1Valid ? {} : s.disabledBtn) }}
                aria-label="Next"
              >
                Next →
              </button>
              <button type="button" onClick={clearForm} style={s.clearBtn} aria-label="Clear form">
                Clear Form
              </button>
            </div>
            {msg && <div style={s.status}>{msg}</div>}
          </form>
        )}

        {/* ---------- Step 2: Faculty ratings (first 1–5) ---------- */}
        {step === 2 && (
          <form onSubmit={submitStep2} style={{ ...s.form, animation: "slideInFromRight 0.5s ease-out" }}>
            <h2 className="form-title" style={s.formTitle}>Rate Your Faculty</h2>
            <div style={s.facultyScroll}>
              {loadingFaculty && <div style={s.loadingText}>Loading faculty…</div>}
              {!loadingFaculty && facultyPage1.length === 0 && (
                <div style={s.loadingText}>
                  No faculty mapped for this batch. You can continue to the next step.
                </div>
              )}
              {facultyPage1.map((fItem, idx) => (
                <div key={fItem.id} style={s.questionWrapper}>
                  <label className="label" style={s.label}>
                    Faculty {idx + 1}: <strong>{fItem.name}</strong><span style={s.required}>*</span>
                  </label>
                  <div className="rating-group" style={s.ratingGroup}>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <label key={rating} className="radio-label" style={s.radioLabel}>
                        <input
                          type="radio"
                          name={`faculty-${fItem.id}-rating`}
                          value={rating}
                          checked={facultyRatings[fItem.id] === rating}
                          onChange={() => onFacultyRatingChange(fItem.id, rating)}
                          required={facultyPage1.length > 0}
                          style={s.radio}
                        />
                        <span style={s.ratingText}>{rating}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={s.actions}>
              <button type="button" onClick={goBack} style={s.backBtn} aria-label="Go back">Back</button>
              <button
                type="submit"
                disabled={!form2Valid}
                style={{ ...s.submitBtn, ...(form2Valid ? {} : s.disabledBtn) }}
                aria-label="Next"
              >
                {facultyPage2.length > 0 ? "Next →" : "Next →"}
              </button>
              <button type="button" onClick={clearForm} style={s.clearBtn} aria-label="Clear form">Clear Form</button>
            </div>
            {msg && <div style={s.status}>{msg}</div>}
          </form>
        )}

        {/* ---------- Step 3: Faculty ratings (next 6–10) + remarks ---------- */}
        {step === 3 && (
          <form onSubmit={submitStep3} style={{ ...s.form, animation: "slideInFromRight 0.5s ease-out" }}>
            <h2 className="form-title" style={s.formTitle}>Rate Your Faculty (continued)</h2>
            <div style={s.facultyScroll}>
              {loadingFaculty && <div style={s.loadingText}>Loading faculty…</div>}
              {!loadingFaculty && facultyPage2.length === 0 && (
                <div style={s.loadingText}>
                  No more faculty in this batch.
                </div>
              )}
              {facultyPage2.map((fItem, idx) => (
                <div key={fItem.id} style={s.questionWrapper}>
                  <label className="label" style={s.label}>
                    Faculty {5 + idx + 1}: <strong>{fItem.name}</strong><span style={s.required}>*</span>
                  </label>
                  <div className="rating-group" style={s.ratingGroup}>
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <label key={rating} className="radio-label" style={s.radioLabel}>
                        <input
                          type="radio"
                          name={`faculty-${fItem.id}-rating`}
                          value={rating}
                          checked={facultyRatings[fItem.id] === rating}
                          onChange={() => onFacultyRatingChange(fItem.id, rating)}
                          required={facultyPage2.length > 0}
                          style={s.radio}
                        />
                        <span style={s.ratingText}>{rating}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  Remarks of the Faculty if any<span style={s.required}>*</span>
                </label>
                <textarea
                  name="remarks"
                  value={form3.remarks}
                  onChange={onChange3}
                  required
                  className="textarea"
                  style={s.textarea}
                  placeholder="Enter any remarks"
                  aria-required="true"
                />
              </div>
            </div>
            <div style={s.actions}>
              <button type="button" onClick={goBack} style={s.backBtn} aria-label="Go back">Back</button>
              <button
                type="submit"
                disabled={!form3Valid}
                style={{ ...s.submitBtn, ...(form3Valid ? {} : s.disabledBtn) }}
                aria-label="Next"
              >
                Next →
              </button>
              <button type="button" onClick={clearForm} style={s.clearBtn} aria-label="Clear form">Clear Form</button>
            </div>
            {msg && <div style={s.status}>{msg}</div>}
          </form>
        )}

        {/* ---------- Step 4: Coordinator & Mentor Feedback ---------- */}
        {step === 4 && (
          <form onSubmit={submitStep4} style={{ ...s.form, animation: "slideInFromRight 0.5s ease-out" }}>
            <h2 className="form-title" style={s.formTitle}>Coordinator & Mentor Feedback</h2>
            <div style={s.facultyScroll}>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  Coordinator Assistance & Response<span style={s.required}>*</span>
                </label>
                <div className="rating-group" style={s.ratingGroup}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label key={rating} className="radio-label" style={s.radioLabel}>
                      <input
                        type="radio"
                        name="coordinatorRating"
                        value={rating}
                        checked={form4.coordinatorRating === rating}
                        onChange={(e) => onChange4(e) || onRatingChange("coordinatorRating", parseInt(e.target.value))}
                        required
                        style={s.radio}
                      />
                      <span style={s.ratingText}>{rating}</span>
                    </label>
                  ))}
                </div>
                <textarea
                  name="coordinatorRemarks"
                  value={form4.coordinatorRemarks}
                  onChange={onChange4}
                  required
                  className="textarea"
                  style={s.textarea}
                  placeholder="Enter remarks about the coordinator"
                  aria-required="true"
                />
              </div>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  Mentor Assistance & Support<span style={s.required}>*</span>
                </label>
                <div className="rating-group" style={s.ratingGroup}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label key={rating} className="radio-label" style={s.radioLabel}>
                      <input
                        type="radio"
                        name="mentorRating"
                        value={rating}
                        checked={form4.mentorRating === rating}
                        onChange={(e) => onChange4(e) || onRatingChange("mentorRating", parseInt(e.target.value))}
                        required
                        style={s.radio}
                      />
                      <span style={s.ratingText}>{rating}</span>
                    </label>
                  ))}
                </div>
                <textarea
                  name="mentorRemarks"
                  value={form4.mentorRemarks}
                  onChange={onChange4}
                  required
                  className="textarea"
                  style={s.textarea}
                  placeholder="Enter remarks about the mentor"
                  aria-required="true"
                />
              </div>
            </div>
            <div style={s.actions}>
              <button type="button" onClick={goBack} style={s.backBtn} aria-label="Go back">Back</button>
              <button
                type="submit"
                disabled={!form4Valid}
                style={{ ...s.submitBtn, ...(form4Valid ? {} : s.disabledBtn) }}
                aria-label="Next"
              >
                Next →
              </button>
              <button type="button" onClick={clearForm} style={s.clearBtn} aria-label="Clear form">Clear Form</button>
            </div>
            {msg && <div style={s.status}>{msg}</div>}
          </form>
        )}

        {/* ---------- Step 5: Others ---------- */}
        {step === 5 && (
          <form onSubmit={submitStep5} style={{ ...s.form, animation: "slideInFromRight 0.5s ease-out" }}>
            <h2 className="form-title" style={s.formTitle}>Other Feedback</h2>
            <div style={s.facultyScroll}>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  Study Materials Provided from Lakshya<span style={s.required}>*</span>
                  <div style={s.hintText}>(1 = Bad, 5 = Excellent)</div>
                </label>
                <div className="rating-group" style={s.ratingGroup}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label key={rating} className="radio-label" style={s.radioLabel}>
                      <input
                        type="radio"
                        name="studyMaterialsRating"
                        value={rating}
                        checked={form5.studyMaterialsRating === rating}
                        onChange={(e) => onChange5(e) || onRatingChange("studyMaterialsRating", parseInt(e.target.value))}
                        required
                        style={s.radio}
                      />
                      <span style={s.ratingText}>{rating}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  Campus Facilities<span style={s.required}>*</span>
                  <div style={s.hintText}>(1 = Bad, 5 = Excellent)</div>
                </label>
                <div className="rating-group" style={s.ratingGroup}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label key={rating} className="radio-label" style={s.radioLabel}>
                      <input
                        type="radio"
                        name="campusFacilitiesRating"
                        value={rating}
                        checked={form5.campusFacilitiesRating === rating}
                        onChange={(e) => onChange5(e) || onRatingChange("campusFacilitiesRating", parseInt(e.target.value))}
                        required
                        style={s.radio}
                      />
                      <span style={s.ratingText}>{rating}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  Overall Service Provided by Lakshya<span style={s.required}>*</span>
                  <div style={s.hintText}>(1 = Bad, 5 = Excellent)</div>
                </label>
                <div className="rating-group" style={s.ratingGroup}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label key={rating} className="radio-label" style={s.radioLabel}>
                      <input
                        type="radio"
                        name="overallServiceRating"
                        value={rating}
                        checked={form5.overallServiceRating === rating}
                        onChange={(e) => onChange5(e) || onRatingChange("overallServiceRating", parseInt(e.target.value))}
                        required
                        style={s.radio}
                      />
                      <span style={s.ratingText}>{rating}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div style={s.actions}>
              <button type="button" onClick={goBack} style={s.backBtn} aria-label="Go back">Back</button>
              <button
                type="submit"
                disabled={!form5Valid}
                style={{ ...s.submitBtn, ...(form5Valid ? {} : s.disabledBtn) }}
                aria-label="Next"
              >
                Next →
              </button>
              <button type="button" onClick={clearForm} style={s.clearBtn} aria-label="Clear form">Clear Form</button>
            </div>
            {msg && <div style={s.status}>{msg}</div>}
          </form>
        )}

        {/* ---------- Step 6: What You Felt ---------- */}
        {step === 6 && (
          <form onSubmit={submitStep6} style={{ ...s.form, animation: "slideInFromRight 0.5s ease-out" }}>
            <h2 className="form-title" style={s.formTitle}>What You Felt</h2>
            <div style={s.facultyScroll}>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  What you Felt Best in Lakshya<span style={s.required}>*</span>
                </label>
                <textarea
                  name="bestExperience"
                  value={form6.bestExperience}
                  onChange={onChange6}
                  required
                  className="textarea"
                  style={s.textarea}
                  placeholder="Write about your best experience"
                  aria-required="true"
                />
              </div>
              <div style={s.questionWrapper}>
                <label className="label" style={s.label}>
                  What Needs to be Improved<span style={s.required}>*</span>
                </label>
                <textarea
                  name="improvements"
                  value={form6.improvements}
                  onChange={onChange6}
                  required
                  className="textarea"
                  style={s.textarea}
                  placeholder="Suggest improvements"
                  aria-required="true"
                />
              </div>
            </div>
            <div style={s.actions}>
              <button type="button" onClick={goBack} style={s.backBtn} aria-label="Go back">Back</button>
              <button
                type="submit"
                disabled={!form6Valid}
                style={{ ...s.submitBtn, ...(form6Valid ? {} : s.disabledBtn) }}
                aria-label="Submit"
              >
                Submit
              </button>
              <button type="button" onClick={clearForm} style={s.clearBtn} aria-label="Clear form">Clear Form</button>
            </div>
            {msg && <div style={s.status}>{msg}</div>}
          </form>
        )}
      </div>

      {showThankYou && (
        <>
          <div className="thank-you-overlay active" onClick={closeThankYou}></div>
          <div className="thank-you-popup" role="dialog" aria-modal="true" aria-label="Thank you">
            <h2 style={{ 
              fontSize: "24px", 
              fontWeight: 700, 
              color: "#1e3a8a", 
              marginBottom: "16px",
              background: "linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              Thank You!
            </h2>
            <p style={{ fontSize: "16px", color: "#1f2937", lineHeight: "1.6", marginBottom: "24px" }}>
              Thank you for sharing your thoughts with us! We value your honest feedback and are committed to creating the best possible learning experience for you.
            </p>
            <button className="thank-you-close" onClick={closeThankYou}>Close</button>
          </div>
        </>
      )}
    </div>
  );
};

const s = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 50%, #a5b4fc 100%)",
    padding: "20px 0",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100vw",
    maxWidth: "100vw",
    overflowX: "hidden",
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    position: "relative",
  },
  formContainer: {
    background: "linear-gradient(145deg, #ffffff 0%, #f8fafc 100%)",
    padding: "24px",
    borderRadius: "20px",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.1)",
    width: "100%",
    maxWidth: "600px",
    margin: "0 auto",
    animation: "fadeIn 0.8s ease-out",
    border: "1px solid rgba(59, 130, 246, 0.1)",
  },
  formTitle: {
    margin: "0 0 16px",
    color: "#1e3a8a",
    fontSize: "32px",
    fontWeight: 700,
    textAlign: "center",
    letterSpacing: "-0.02em",
    background: "linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  form: { 
    display: "flex", 
    flexDirection: "column", 
    gap: 16,
    padding: "12px",
    background: "rgba(255, 255, 255, 0.8)",
    borderRadius: "16px",
    boxShadow: "inset 0 2px 8px rgba(0, 0, 0, 0.05)",
  },
  questionWrapper: {
    background: "linear-gradient(145deg, #f8fafc 0%, #e0e7ff 100%)",
    padding: "12px",
    borderRadius: "12px",
    marginBottom: "12px",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
    transition: "transform 0.2s ease",
  },
  label: { 
    display: "block", 
    fontSize: "16px", 
    fontWeight: 600, 
    color: "#1e3a8a", 
    marginBottom: "8px",
    background: "linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  required: { 
    color: "#ef4444", 
    marginLeft: "6px", 
    fontWeight: 700 
  },
  input: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "10px",
    border: "1px solid rgba(59, 130, 246, 0.2)",
    background: "rgba(255, 255, 255, 0.9)",
    fontSize: "16px",
    color: "#1f2937",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    outline: "none",
  },
  textarea: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "10px",
    border: "1px solid rgba(59, 130, 246, 0.2)",
    background: "rgba(255, 255, 255, 0.9)",
    fontSize: "16px",
    color: "#1f2937",
    minHeight: "100px",
    resize: "vertical",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    outline: "none",
  },
  radioGroup: { 
    display: "flex", 
    flexDirection: "column", 
    gap: "8px", 
    flexWrap: "nowrap", 
    padding: "8px", 
    background: "rgba(255, 255, 255, 0.95)", 
    borderRadius: "10px",
  },
  ratingGroup: { 
    display: "flex", 
    flexDirection: "row", 
    gap: "8px", 
    flexWrap: "nowrap", 
    justifyContent: "space-between",
    marginTop: "8px", 
    padding: "8px", 
    background: "rgba(255, 255, 255, 0.95)", 
    borderRadius: "10px",
  },
  radioLabel: { 
    display: "flex", 
    alignItems: "center", 
    fontSize: "16px", 
    color: "#1f2937", 
    cursor: "pointer", 
    padding: "6px 10px", 
    borderRadius: "8px", 
    transition: "background 0.2s ease",
  },
  radio: { 
    marginRight: "10px", 
    cursor: "pointer", 
    accentColor: "#3b82f6", 
    width: "18px", 
    height: "18px",
  },
  radioText: {
    fontSize: "16px",
    color: "#1f2937",
  },
  ratingText: {
    fontSize: "16px",
    color: "#1f2937",
    padding: "4px 8px",
    background: "linear-gradient(145deg, #e0e7ff 0%, #f8fafc 100%)",
    borderRadius: "8px",
    transition: "background 0.2s ease",
  },
  facultyScroll: { 
    overflowY: "auto", 
    maxHeight: "450px", 
    marginBottom: "16px", 
    paddingRight: "8px",
  },
  actions: { 
    marginTop: "16px", 
    display: "flex", 
    justifyContent: "space-between", 
    gap: "12px",
  },
  backBtn: {
    background: "linear-gradient(90deg, #6b7280 0%, #4b5563 100%)",
    color: "#ffffff",
    border: "none",
    padding: "12px 24px",
    borderRadius: "10px",
    fontSize: "16px",
    fontWeight: 600,
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  },
  submitBtn: {
    background: "linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)",
    color: "#ffffff",
    border: "none",
    padding: "12px 32px",
    borderRadius: "10px",
    fontSize: "16px",
    fontWeight: 600,
    boxShadow: "0 6px 20px rgba(59, 130, 246, 0.3)",
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  },
  clearBtn: {
    background: "transparent",
    color: "#6b7280",
    border: "1px solid #6b7280",
    padding: "12px 24px",
    borderRadius: "10px",
    fontSize: "16px",
    fontWeight: 600,
    cursor: "pointer",
    transition: "border-color 0.2s ease, color 0.2s ease",
  },
  disabledBtn: { 
    background: "linear-gradient(90deg, #9ca3af 0%, #6b7280 100%)", 
    cursor: "not-allowed", 
    boxShadow: "none", 
    opacity: 0.7,
  },
  status: {
    marginTop: "12px",
    color: "#1e40af",
    fontSize: "15px",
    fontWeight: 500,
    textAlign: "center",
    padding: "12px 24px",
    background: "rgba(59, 130, 246, 0.1)",
    borderRadius: "10px",
    border: "1px solid rgba(59, 130, 246, 0.2)",
  },
  loadingText: {
    color: "#6b7280",
    fontSize: "16px",
    textAlign: "center",
    padding: "8px",
    background: "rgba(255, 255, 255, 0.9)",
    borderRadius: "10px",
  },
  hintText: {
    fontSize: "14px",
    color: "#4b5563",
    marginTop: "4px",
    marginBottom: "4px",
  },
};

export default Form;

