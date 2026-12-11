import React, { useState } from "react";
import { Lock, Send } from "lucide-react";
import { apiRequest } from "../lib/api";

export interface MessageItem {
  id: string;
  sender_name?: string;
  sender_role: string;
  body: string;
  created_at: string;
}

export const CaseMessaging: React.FC<{
  caseId: string;
  messages: MessageItem[];
  onSent: () => void;
}> = ({ caseId, messages, onSent }) => {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError(null);
    try {
      await apiRequest(`/messages/${caseId}`, { method: "POST", body: { body: body.trim() } });
      setBody("");
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5DACB] bg-[#FAF6F0] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5DACB]/80">
        <h4 className="font-semibold text-sm text-[#3E2D23] flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-[#546B4D]" aria-hidden="true" />
          Authorized Human Support Messaging
        </h4>
        <span className="text-[11px] text-[#786355]">
          Visible only to authorized case participants
        </span>
      </div>

      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CBB9] bg-[#FFFDF9] p-4 text-center text-xs text-[#786355]">
            No messages yet. Start a confidential conversation below.
          </div>
        ) : (
          messages.map((m) => {
            const isStaff =
              m.sender_role === "coordinator" ||
              m.sender_role === "professional" ||
              m.sender_role === "admin";
            return (
              <div
                key={m.id}
                className={`rounded-xl border p-3.5 text-sm ${
                  isStaff
                    ? "bg-[#FFFDF9] border-[#E5DACB]"
                    : "bg-white border-[#D8CBB9]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#786355] mb-1.5">
                  <span className="font-semibold text-[#3E2D23] inline-flex items-center gap-1.5">
                    {m.sender_name || "Participant"}
                    <span className="font-medium uppercase tracking-wider text-[10px] px-1.5 py-0.5 rounded bg-[#F1EAE0] text-[#544135]">
                      {m.sender_role}
                    </span>
                  </span>
                  <span className="tabular-nums text-[11px]">
                    {new Date(m.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-[#3E2D23] whitespace-pre-wrap leading-relaxed">{m.body}</p>
              </div>
            );
          })
        )}
      </div>

      {error && (
        <p className="text-xs text-[#9E3E33] bg-[#F9E7E5] px-3 py-2 rounded-lg">{error}</p>
      )}

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message to your coordinator or assigned professional..."
          className="flex-1 rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm text-[#3E2D23] placeholder:text-[#9A8577]"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          Send
        </button>
      </form>
    </div>
  );
};
