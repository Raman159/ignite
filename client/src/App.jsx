import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { qc } from "./config/queryClient.js";
import { AuthProvider } from "./context/AuthContext.jsx";
import { AppShell } from "./layouts/AppShell.jsx";
import { ToastViewport } from "./components/ToastViewport.jsx";
import { Landing } from "./pages/public/Landing.jsx";
import { AuthPage } from "./pages/auth/AuthPage.jsx";
export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <AuthProvider>
          <ToastViewport />
          <Routes>
            <Route path="/" element={<Landing />} />
            {[
              "login",
              "register",
              "verify-email",
              "forgot-password",
              "reset-password",
            ].map((mode) => (
              <Route
                key={mode}
                path={"/" + mode}
                element={<AuthPage key={mode} mode={mode} />}
              />
            ))}
            <Route path="/app/*" element={<AppShell />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
