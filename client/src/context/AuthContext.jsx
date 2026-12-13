import React, { useState, useEffect, useContext, createContext } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { api, post } from "../api/client.js";
import { eligible } from "../utils/format.js";
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const client = useQueryClient();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api("/auth/me"),
    retry: false,
    refetchInterval: (q) =>
      q.state.data && !eligible(q.state.data) ? 10000 : false,
  });
  const user = me.data;
  const [socket, setSocket] = useState(null),
    [live, setLive] = useState(false);
  useEffect(() => {
    if (!eligible(user)) return;
    const s = io({
      withCredentials: true,
    });
    setSocket(s);
    const refresh = () => client.invalidateQueries();
    s.on("connect", () => {
      setLive(true);
      refresh();
    });
    s.on("disconnect", () => {
      setLive(false);
      client.invalidateQueries({
        queryKey: ["me"],
      });
    });
    for (const e of [
      "message:new",
      "message:read",
      "notification:new",
      "conversation:changed",
      "quote:changed",
      "campaign:changed",
      "support:changed",
      "account:changed",
      "admin:changed",
      "social:metrics-updated",
      "social:discovery-updated",
      "influencer:changed",
    ])
      s.on(e, refresh);
    return () => {
      s.disconnect();
      setSocket(null);
      setLive(false);
    };
  }, [user?.id, Boolean(eligible(user)), client]);
  return (
    <Ctx.Provider
      value={{
        user,
        loading: me.isPending,
        error: me.error,
        socket,
        live,
        refresh: () =>
          client.invalidateQueries({
            queryKey: ["me"],
          }),
        async logout() {
          await post("/auth/logout");
          client.clear();
          window.location.assign("/login");
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
