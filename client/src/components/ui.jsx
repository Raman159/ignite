import React from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { errorText } from "../utils/format.js";
import { errorWasToasted } from "../utils/toast.js";

export function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  type = "button",
  className = "",
  children,
  ...props
}) {
  const variantClass =
    variant === "secondary" ? "btn-secondary" : `btn-${variant}`;

  return (
    <button
      {...props}
      type={type}
      className={`btn ${variantClass}${loading ? " btn-loading" : ""} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && (
        <LoaderCircle className="btn-spinner" size={16} aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export function ErrorBox({ error }) {
  return error && !errorWasToasted(error) ? (
    <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
      {errorText(error)}
    </div>
  ) : null;
}
export function Empty({ children = "Nothing here yet." }) {
  return (
    <div className="panel py-12 text-center text-sm text-muted">{children}</div>
  );
}
export function Loading() {
  return <div className="panel animate-pulse text-sm text-muted">Loading…</div>;
}
export function QueryState({ q, children }) {
  return q.isPending ? (
    <Loading />
  ) : q.error ? (
    <ErrorBox error={q.error} />
  ) : (
    children(q.data)
  );
}
export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function PageTitle({
  eyebrow = "Workspace",
  title,
  description,
  action,
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1>{title}</h1>
        {description && (
          <p className="mt-2 text-sm text-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
export function Pagination({ page, setPage, total, size }) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted">
      <span>
        {total} results · Page {page}
      </span>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} /> Previous
        </Button>
        <Button
          variant="secondary"
          disabled={page * size >= total}
          onClick={() => setPage(page + 1)}
        >
          Next <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}