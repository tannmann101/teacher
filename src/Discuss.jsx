import { Card, Btn, Note } from "./ui";
import { SANS, MONO, INK, MUTE, TEAL, TEAL_SOFT } from "./theme";

// Thread list, newest first -- a new thread per sit-down session, never
// grouped by topic, never one continuous stream.
export default function Discuss({ threads, onOpenThread, onNewThread }) {
  const sorted = (threads || []).slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
        <Btn small primary color={TEAL} onClick={onNewThread}>+ New session</Btn>
      </div>

      {sorted.length === 0 ? (
        <Note>No sessions yet -- start one whenever you sit down to talk.</Note>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {sorted.map((thread) => (
            <Card key={thread.id} style={{ cursor: "pointer" }}>
              <div onClick={() => onOpenThread(thread.id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: TEAL_SOFT, border: `1px solid ${TEAL}`, flex: "none" }} />
                  <span style={{ fontFamily: SANS, fontSize: 14, fontWeight: 600, color: INK }}>{thread.title}</span>
                </div>
                <span style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE }}>
                  {new Date(thread.updatedAt || thread.createdAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
