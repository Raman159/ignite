import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { qc } from "./config/queryClient.js";
import { AuthProvider } from "./context/AuthContext.jsx";
import { AppShell } from "./layouts/AppShell.jsx";
import { ToastViewport } from "./components/ToastViewport.jsx";
import { Landing } from "./pages/public/Landing.jsx";
import { AuthPage } from "./pages/auth/AuthPage.jsx";
import { RegistrationForm } from "./pages/public/form/RegistrationForm.jsx";
import { EditForm } from "./pages/public/form/EditForm.jsx";
import { PrivacyTerms } from "./pages/public/PrivacyTerms.jsx";
import { NotFound } from "./pages/public/NotFound.jsx";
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
            <Route path="/form/register/:token" element={<RegistrationForm />} />
            <Route path="/form/edit/:token" element={<EditForm />} />
            <Route path="/privacy-terms" element={<PrivacyTerms />} />
            <Route path="/app/*" element={<AppShell />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
