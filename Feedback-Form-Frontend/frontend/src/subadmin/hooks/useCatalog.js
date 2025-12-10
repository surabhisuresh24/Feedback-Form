// src/hooks/useCatalog.js
import { useEffect, useMemo, useState } from "react";
import { fetchJson } from "../public/api";

export function useCatalog() {
  const [branches, setBranches] = useState([]);
  const [courses, setCourses]   = useState([]);
  const [batches, setBatches]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true); setError("");
      try {
        const [b, c, ba] = await Promise.all([
          fetchJson("/subadmin/branches/"),
          fetchJson("/subadmin/courses/"),
          fetchJson("/subadmin/batches/"),
        ]);
        setBranches(b || []); setCourses(c || []); setBatches(ba || []);
      } catch (e) { setError(e.message || "Failed to load data"); }
      finally { setLoading(false); }
    })();
  }, []);

  // simple helpers
  const coursesByBranch = useMemo(
    () => (branchId) => courses.filter(x => String(x.branch ?? "") === String(branchId ?? "")),
    [courses]
  );
  const batchesByCourse = useMemo(
    () => (courseId) => batches.filter(x => String(x.course ?? "") === String(courseId ?? "")),
    [batches]
  );

  return { branches, courses, batches, coursesByBranch, batchesByCourse, loading, error };
}
