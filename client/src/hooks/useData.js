import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client.js";
export const useData = (path, key = path, enabled = true) => useQuery({
  queryKey: [key],
  queryFn: () => api(path),
  enabled
});
