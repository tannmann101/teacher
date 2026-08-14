import { useState } from "react";
import { FORMATS } from "./constants";
import { Btn, Input, Textarea, Select, Card } from "./ui";
import { MONO, MUTE, INK, LINE } from "./theme";

const BLANK = { title: "", format: "reference-note", source: "", notes: "", tags: "" };

// Capture/edit form -- the single entry point for all raw material into the
// app (art, poetry, music references, quotes, facts, opinions, questions).
// `item` present = editing; absent = creating. `defaultFormat` seeds the
// format select when opened from inside a specific Browse folder.
export default function ItemForm({ item, defaultFormat, onSave, onCancel }) {
  const [form, setForm] = useState(() => {
    if (item) return { ...BLANK, ...item, tags: (item.tags || []).join(", ") };
    return { ...BLANK, format: defaultFormat || BLANK.format };
  });
  const [saving, setSaving] = useState(false);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await onSave({
        id: item?.id,
        title: form.title.trim(),
        format: form.format,
        source: form.source.trim(),
        notes: form.notes,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        createdAt: item?.createdAt || Date.now(),
        ...(item?.blocks ? { blocks: item.blocks } : {}),
        ...(item?.canvasNodes ? { canvasNodes: item.canvasNodes } : {}),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={{ marginBottom: 20 }}>
      <div style={{ display: "grid", gap: 10 }}>
        <label style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Title
          <div style={{ marginTop: 4 }}>
            <Input value={form.title} onChange={set("title")} placeholder="e.g. Athanasius on theosis" onEnter={submit} />
          </div>
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Format
            <div style={{ marginTop: 4 }}>
              <Select value={form.format} onChange={set("format")} options={FORMATS.map((f) => ({ id: f.id, label: f.singular }))} width="100%" />
            </div>
          </label>
          <label style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Source (optional)
            <div style={{ marginTop: 4 }}>
              <Input value={form.source} onChange={set("source")} placeholder="e.g. Tradition notebook" />
            </div>
          </label>
        </div>

        <label style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Notes
          <div style={{ marginTop: 4 }}>
            <Textarea value={form.notes} onChange={set("notes")} placeholder="The actual content -- quote, fact, concept, question, prompt…" rows={5} />
          </div>
        </label>

        <label style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Tags (optional, comma-separated)
          <div style={{ marginTop: 4 }}>
            <Input value={form.tags} onChange={set("tags")} placeholder="e.g. poetry, advent, hermeneutics" />
          </div>
        </label>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
          <Btn onClick={onCancel} color={MUTE} disabled={saving}>Cancel</Btn>
          <Btn onClick={submit} color={INK} primary disabled={saving || !form.title.trim()}>
            {saving ? "Saving…" : item ? "Save changes" : "Capture"}
          </Btn>
        </div>
      </div>
    </Card>
  );
}
