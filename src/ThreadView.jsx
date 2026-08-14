import { useState } from "react";
import { useMessages } from "./useThreads";
import { Card, Btn, Note } from "./ui";
import { SANS, MONO, INK, MUTE, LINE, TEAL, BG } from "./theme";
import { IconBack } from "./icons";

function Bubble({ message, mine }) {
  return (
    <div style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start" }}>
      <div style={{
        maxWidth: "72%", padding: "8px 12px", borderRadius: 14,
        background: mine ? TEAL : BG, color: mine ? "#FFF" : INK,
        border: mine ? "none" : `1px solid ${LINE}`,
      }}>
        {!mine && <div style={{ fontFamily: MONO, fontSize: 10, color: TEAL, marginBottom: 2 }}>{message.senderEmail}</div>}
        <div style={{ fontFamily: SANS, fontSize: 13.5, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{message.text}</div>
        <div style={{ fontFamily: MONO, fontSize: 9.5, color: mine ? "rgba(255,255,255,0.7)" : MUTE, marginTop: 3, textAlign: "right" }}>
          {new Date(message.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}

// A single session's live message list + composer -- the `?thread=`
// deep-link target. Messages are append-only (no edit/delete offered here).
export default function ThreadView({ thread, currentUserEmail, onClose }) {
  const { messages, sendMessage } = useMessages(thread.id);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await sendMessage(text, currentUserEmail);
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card style={{ maxWidth: 640, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <button
          onClick={onClose}
          style={{ display: "flex", alignItems: "center", gap: 6, border: "none", background: "transparent", cursor: "pointer", fontFamily: SANS, fontSize: 13.5, fontWeight: 700, color: INK, padding: 0 }}
        >
          <IconBack width={14} height={14} /> {thread.title}
        </button>
      </div>

      <div style={{ display: "grid", gap: 8, minHeight: 200, maxHeight: 440, overflowY: "auto", padding: "4px 2px" }}>
        {messages === null ? (
          <Note>loading…</Note>
        ) : messages.length === 0 ? (
          <Note>No messages yet -- say something to start the conversation.</Note>
        ) : (
          messages.map((m) => <Bubble key={m.id} message={m} mine={m.senderEmail === currentUserEmail} />)
        )}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 12, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder="Say something…"
          style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 10, padding: "8px 10px", fontSize: 13, fontFamily: SANS, color: INK, background: BG }}
        />
        <Btn primary color={TEAL} onClick={submit} disabled={sending || !text.trim()}>Send</Btn>
      </div>
    </Card>
  );
}
