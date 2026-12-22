import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { showErrorToast } from "../utils/toast.js";
export function useAction() {
  const [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  const client = useQueryClient();
  return {
    error,
    busy,
    run: async fn => {
      setBusy(true);
      setError(null);
      try {
        const v = await fn();
        await client.invalidateQueries();
        return v;
      } catch (e) {
        setError(e);
        showErrorToast(e);
        return undefined;
      } finally {
        setBusy(false);
      }
    }
  };
}
