import React, { useState, useEffect, useContext, createContext, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { api, post } from "../api/client.js";
import { eligible } from "../utils/format.js";
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const client = useQueryClient();
  const loggingOut = useRef(false);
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
    const s = io(import.meta.env.VITE_API_URL || window.location.origin, {
      withCredentials: true,
    });
    setSocket(s);
    const refresh = (event) =>
      client.invalidateQueries({
        predicate: ({ queryKey }) => {
          const isInfluencerList =
            typeof queryKey[0] === "string" &&
            queryKey[0].startsWith("/influencers?");
          return event === "influencer:changed"
            ? isInfluencerList
            : !event || !isInfluencerList;
        },
      });
    s.on("connect", () => {
      setLive(true);
      refresh();
    });
    s.on("disconnect", () => {
      setLive(false);
      if (!loggingOut.current)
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
      s.on(e, () => refresh(e));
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
          loggingOut.current = true;
          try {
            await post("/auth/logout");
          } catch (e) {
            if (e.status !== 401) {
              loggingOut.current = false;
              throw e;
            }
          }
          client.clear();
          window.location.assign("/login");
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
