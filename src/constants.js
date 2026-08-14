// constants.js
// The Item schema's fixed vocabulary -- kept in one place since it's
// mirrored in firestore.rules (isValidItem) and must stay in sync with it.

import { IconLesson, IconPresentation, IconPrompt, IconNote } from "./icons";

export const FORMATS = [
  { id: "lesson", label: "Lessons", singular: "Lesson", icon: IconLesson },
  { id: "presentation", label: "Presentations", singular: "Presentation", icon: IconPresentation },
  { id: "discussion-prompt", label: "Discussion Prompts", singular: "Discussion Prompt", icon: IconPrompt },
  { id: "reference-note", label: "Reference Notes", singular: "Reference Note", icon: IconNote },
];

export const formatLabel = (id) => FORMATS.find((f) => f.id === id)?.label || id;
export const formatSingular = (id) => FORMATS.find((f) => f.id === id)?.singular || id;
export const formatIcon = (id) => FORMATS.find((f) => f.id === id)?.icon || IconNote;

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export const blankBlock = () => ({ id: uid(), text: "", linkedItemIds: [] });
export const blankNode = (x = 40, y = 40) => ({ id: uid(), x, y, text: "", linkedItemId: null, color: null });

// A lesson is "ready to teach from" when it has an outline (blocks) and
// every block has at least one linked source -- structural completeness,
// not a manual status the user has to remember to flip.
export function isLessonReady(item) {
  if (item.format !== "lesson") return false;
  const blocks = item.blocks || [];
  return blocks.length > 0 && blocks.every((b) => (b.linkedItemIds || []).length > 0);
}

export function previewText(item, max = 140) {
  const text = (item.notes || "").trim();
  if (text.length <= max) return text;
  return text.slice(0, max).trimEnd() + "…";
}
