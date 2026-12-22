import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

let nextToastId = 0;

export function ToastViewport() {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  useEffect(() => {
    function dismiss(id) {
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }

    function receive(event) {
      const { type, message } = event.detail || {};
      if (!message) return;
      const id = ++nextToastId;
      setToasts((current) => [...current.slice(-3), { id, type, message }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), type === "error" ? 6000 : 4000),
      );
    }

    window.addEventListener("ignite:toast", receive);
    return () => {
      window.removeEventListener("ignite:toast", receive);
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
    };
  }, []);

  function dismiss(id) {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  return (
    <div className="fixed right-4 top-4 z-[100] grid w-[min(24rem,calc(100vw-2rem))] gap-2">
      {toasts.map(({ id, type, message }) => {
        const isError = type === "error";
        const Icon = isError ? AlertCircle : CheckCircle2;
        return (
          <div
            key={id}
            role={isError ? "alert" : "status"}
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm shadow-lg ${
              isError
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-green-200 bg-green-50 text-green-800"
            }`}
          >
            <Icon className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
            <p className="min-w-0 flex-1">{message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              className="shrink-0"
              onClick={() => dismiss(id)}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
