const reportedErrors = new WeakSet();

export function showToast(type, message) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("ignite:toast", {
        detail: { type, message },
      }),
    );
  }
}

export function showErrorToast(error) {
  if (error?.status === 401 && error.message === "Sign in to continue.")
    return;
  if (error && typeof error === "object") {
    if (reportedErrors.has(error)) return;
    reportedErrors.add(error);
  }
  showToast("error", error?.message || String(error));
}

export function errorWasToasted(error) {
  return Boolean(error && typeof error === "object" && reportedErrors.has(error));
}
