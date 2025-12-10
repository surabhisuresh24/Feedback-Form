// src/main.jsx
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import "./index.css";
import App from "./App.jsx";            // public home
import Form from "./form.jsx";          // public form page
import SubAdminApp from "./subadmin/SubAdminApp.jsx"; // sub-admin area

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<App />} />
        <Route path="/form" element={<Form />} />

        {/* Sub-Admin (login + CRUD for Faculty/Batch/Course/Branch) */}
        <Route path="/sub-admin/*" element={<SubAdminApp />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
