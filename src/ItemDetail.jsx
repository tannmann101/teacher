import { useState } from "react";
import ItemForm from "./ItemForm";
import { Modal, Card, Btn, Pill } from "./ui";
import { SANS, MONO, INK, MUTE, LINE, FORMAT_COLORS, softTint, READY, READY_SOFT, NOT_READY } from "./theme";
import { formatSingular, isLessonReady } from "./constants";

// Full read/edit view of a single item, rendered as an overlay so it works
// from anywhere (Browse, a deep-link) without a router. This is the `?item=`
// deep-link target -- the shareable url a future Secretary app would point at.
export default function ItemDetail({ item, onSave, onDelete, onClose, onOpenBuilder, onOpenPresentation }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!item) return null;

  if (editing) {
    return (
      <Modal onClose={() => setEditing(false)} wide>
        <ItemForm
          item={item}
          onSave={async (patch) => { await onSave(patch); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      </Modal>
    );
  }

  const color = FORMAT_COLORS[item.format] || MUTE;
  const ready = item.format === "lesson" ? isLessonReady(item) : null;

  return (
    <Modal onClose={onClose} wide>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Pill color={color} tint={softTint(color)}>{formatSingular(item.format)}</Pill>
            {ready !== null && (
              <Pill color={ready ? READY : NOT_READY} tint={ready ? READY_SOFT : undefined}>
                {ready ? "ready to teach" : "needs sources"}
              </Pill>
            )}
          </div>
          <button
            onClick={onClose}
            style={{ border: "none", background: "transparent", cursor: "pointer", color: MUTE, fontFamily: MONO, fontSize: 18, lineHeight: 1, padding: 0 }}
            aria-label="Close"
          >×</button>
        </div>

        <h2 style={{ fontFamily: SANS, fontSize: 19, fontWeight: 700, color: INK, margin: "12px 0 4px" }}>{item.title}</h2>
        {item.source && <div style={{ fontFamily: MONO, fontSize: 11.5, color: MUTE, marginBottom: 12 }}>{item.source}</div>}

        {item.notes && (
          <div style={{ fontFamily: SANS, fontSize: 13.5, color: INK, lineHeight: 1.65, whiteSpace: "pre-wrap", marginBottom: 12 }}>
            {item.notes}
          </div>
        )}

        {item.tags && item.tags.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {item.tags.map((t) => <Pill key={t}>{t}</Pill>)}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end", marginTop: 8, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
          {item.format === "lesson" && onOpenBuilder && (
            <Btn color={color} onClick={() => onOpenBuilder(item)}>Open in Builder</Btn>
          )}
          {item.format === "presentation" && onOpenPresentation && (
            <Btn color={color} onClick={() => onOpenPresentation(item)}>Open in Presentation Mode</Btn>
          )}
          <Btn color={MUTE} onClick={() => setEditing(true)}>Edit</Btn>
          {confirmDelete ? (
            <>
              <Btn color={MUTE} onClick={() => setConfirmDelete(false)}>Cancel</Btn>
              <Btn color="#8C3B2E" primary onClick={() => onDelete(item.id)}>Confirm delete</Btn>
            </>
          ) : (
            <Btn color="#8C3B2E" onClick={() => setConfirmDelete(true)}>Delete</Btn>
          )}
        </div>
      </Card>
    </Modal>
  );
}
