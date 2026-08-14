// dnd.js
// Drag-and-drop helpers -- no external library. Two distinct payload types
// let a single drop handler disambiguate "link a new source" from
// "reorder an existing block": text/plain carries an item id (dragged from
// the Browse picker), text/x-block-index carries a block's position
// (dragged by its own handle, for reordering).

export function dragItemStart(e, itemId) {
  e.dataTransfer.setData("text/plain", itemId);
  e.dataTransfer.effectAllowed = "copy";
}

export function dragBlockStart(e, index) {
  e.dataTransfer.setData("text/x-block-index", String(index));
  e.dataTransfer.effectAllowed = "move";
}

export function allowDrop(e) {
  e.preventDefault();
}

export function getDraggedItemId(e) {
  return e.dataTransfer.getData("text/plain") || null;
}

export function getDraggedBlockIndex(e) {
  const v = e.dataTransfer.getData("text/x-block-index");
  return v === "" ? null : Number(v);
}

export function moveInArray(arr, from, to) {
  const next = arr.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

// Presentation canvas positioning -- stored as percentages of the canvas's
// own bounding rect (not pixels), so a node's spot stays put across window
// resizes and across devices with different screen sizes at the table.
export function clampPercent(v) {
  return Math.max(0, Math.min(100, v));
}

export function percentFromEvent(e, rect) {
  return {
    x: clampPercent(((e.clientX - rect.left) / rect.width) * 100),
    y: clampPercent(((e.clientY - rect.top) / rect.height) * 100),
  };
}
