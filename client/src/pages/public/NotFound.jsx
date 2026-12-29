import React from "react";
import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <div className="text-8xl font-black text-accent">404</div>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to="/" className="mt-6 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white">
        Back home
      </Link>
    </div>
  );
}