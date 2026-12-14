import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageCircle, Send } from "lucide-react";
import { api, post } from "../../api/client.js";
import { date } from "../../utils/format.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import { ErrorBox, QueryState, PageTitle } from "../../components/ui.jsx";
export function Messages() {
  const { user, socket } = useAuth(),
    [params, setParams] = useSearchParams(),
    cid = params.get("conversation"),
    list = useData("/conversations"),
    messages = useData(
      `/conversations/${cid}/messages`,
      ["messages", cid].join(":"),
      Boolean(cid),
    ),
    a = useAction(),
    [draft, setDraft] = useState(""),
    [typing, setTyping] = useState(false),
    [older, setOlder] = useState([]);
  useEffect(() => {
    setDraft("");
    setOlder([]);
    setTyping(false);
  }, [cid]);
  useEffect(() => {
    if (!socket) return;
    let timeout;
    const handler = (p) => {
      if (String(p.conversationId) !== String(cid)) return;
      setTyping(p.typing);
      clearTimeout(timeout);
      timeout = setTimeout(() => setTyping(false), 2500);
    };
    socket.on("typing", handler);
    return () => {
      socket.off("typing", handler);
      clearTimeout(timeout);
    };
  }, [socket, cid]);
  useEffect(() => {
    const unread = messages.data?.filter(
      (m) => String(m.sender_id) !== user.id && !m.read_at,
    );
    if (cid && unread?.length)
      post(`/conversations/${cid}/read`, {
        throughId: String(unread.at(-1).id),
      }).catch(() => {});
  }, [cid, messages.data, user.id]);
  const all = [
    ...new Map(
      [...older, ...(messages.data || [])].map((m) => [String(m.id), m]),
    ).values(),
  ];
  return (
    <>
      <PageTitle
        title="Messages"
        description="Your conversations, in real time."
      />
      <div className="grid overflow-hidden rounded-2xl border bg-white md:grid-cols-[280px_1fr]">
        <div className="border-b md:border-b-0 md:border-r">
          <div className="border-b p-4 font-semibold">Inbox</div>
          <QueryState q={list}>
            {(items) =>
              items.length ? (
                items.map((c) => (
                  <button
                    key={c.id}
                    onClick={() =>
                      setParams({
                        conversation: c.id,
                      })
                    }
                    className={`block w-full border-b p-4 text-left ${String(c.id) === cid ? "bg-orange-50" : ""}`}
                  >
                    <div className="flex justify-between font-semibold text-sm">
                      {c.peer_name}
                      {Number(c.unread) > 0 && (
                        <span className="pill text-accent">{c.unread}</span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-muted">
                      {c.last_message || "Start a conversation"}
                    </p>
                  </button>
                ))
              ) : (
                <p className="p-4 text-sm text-muted">No conversations yet.</p>
              )
            }
          </QueryState>
        </div>
        <div className="flex min-h-[540px] flex-col">
          {cid ? (
            <>
              <div className="border-b p-4 font-semibold">
                {list.data?.find((c) => String(c.id) === cid)?.peer_name ||
                  "Conversation"}
              </div>
              <div className="flex-1 space-y-3 overflow-auto p-4 max-h-[520px]">
                <ErrorBox error={a.error} />
                <QueryState q={messages}>
                  {(data) => (
                    <>
                      {(older.length || data.length >= 50) &&
                        all.length > 0 && (
                          <button
                            className="btn-light mx-auto flex"
                            onClick={() =>
                              a.run(async () => {
                                const r = await api(
                                  `/conversations/${cid}/messages?before=${all[0].id}`,
                                );
                                setOlder((x) => [...r, ...x]);
                              })
                            }
                          >
                            Load earlier messages
                          </button>
                        )}
                      {all.map((m) => (
                        <div
                          key={m.id}
                          className={`flex ${String(m.sender_id) === user.id ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-3 ${String(m.sender_id) === user.id ? "bg-accent text-white" : "bg-gray-100"}`}
                          >
                            <p className="whitespace-pre-wrap break-words text-sm">
                              {m.body}
                            </p>
                            <p className="mt-1 text-[10px] opacity-60">
                              {date(m.created_at)}{" "}
                              {String(m.sender_id) === user.id &&
                                (m.read_at ? " · Read" : " · Sent")}
                            </p>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </QueryState>
                {typing && <p className="text-xs text-muted">Typing…</p>}
              </div>
              <form
                className="flex gap-2 border-t p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  a.run(async () => {
                    await post(`/conversations/${cid}/messages`, {
                      body: draft,
                      clientId: crypto.randomUUID(),
                    });
                    setDraft("");
                    socket?.emit("typing", {
                      conversationId: cid,
                      typing: false,
                    });
                  });
                }}
              >
                <input
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    socket?.emit("typing", {
                      conversationId: cid,
                      typing: true,
                    });
                  }}
                  maxLength={4000}
                  placeholder="Write a message"
                  aria-label="Message"
                />
                <button
                  className="btn-primary"
                  disabled={a.busy || !draft.trim()}
                  aria-label="Send"
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          ) : (
            <div className="m-auto p-8 text-center text-muted">
              <MessageCircle className="mx-auto mb-3" size={32} />
              <p>Select a conversation to get started.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}