import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getAccess } from "./api";   // was getToken

export default function Guard() {
  const has = !!getAccess();
  return has ? <Outlet /> : <Navigate to="/sub-admin/login" replace />;
}
