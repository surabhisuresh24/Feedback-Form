import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Guard from "./Guard";
import Layout from "./Layout";
import Login from "./Login";
import Branches from "./pages/Branches";
import Courses from "./pages/Courses";
import Batches from "./pages/Batches";
import Faculty from "./pages/Faculty";
import BulkUpload from "./pages/BulkUpload";
import FeedbackResponses from "./pages/FeedbackResponses"; // ← NEW

export default function SubAdminApp() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Guard />}>
        <Route element={<Layout />}>
          <Route index element={<div>Welcome to Sub-Admin</div>} />
          <Route path="branches" element={<Branches />} />
          <Route path="courses" element={<Courses />} />
          <Route path="batches" element={<Batches />} />
          <Route path="faculty" element={<Faculty />} />
          <Route path="bulk-upload" element={<BulkUpload />} />
          <Route path="feedback-responses" element={<FeedbackResponses />} /> {/* ← NEW */}
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/sub-admin" replace />} />
    </Routes>
  );
}
