import { useState, useRef, useCallback } from "react";
import Browse from "./Browse";
import { Card, Btn, Note } from "./ui";
import {
  SANS, MONO, INK, MUTE, LINE, GOLD,
  PRESENT_BG, PRESENT_CARD, PRESENT_INK, PRESENT_MUTE, PRESENT_LINE,
} from "./theme";
import { blankNode } from "./constants";
import { allowDrop, getDraggedItemId, percentFromEvent } from "./dnd";
import { IconBack } from "./icons";

// A single freeform node -- either a linked source (shows that item's
// title/preview) or a standalone text node. `dark` switches its palette for
// presentation mode without changing its drag/edit behavior.
function CanvasNode({ node, linkedItem, dark, onPointerDown, onRemove, onTextChange, editable }) {
  const label = linkedItem ? linkedItem.title : node.text;
  return (
    <div
      onPointerDown={onPointerDown}
      style={{
        position: "absolute", left: `${node.x}%`, top: `${node.y}%`, transform: "translate(-50%, -50%)",
        maxWidth: 220, minWidth: 120, padding: "10px 12px", borderRadius: 12, cursor: "grab", userSelect: "none",
        background: dark ? PRESENT_CARD : "#FFF", border: `1px solid ${dark ? PRESENT_LINE : LINE}`,
        boxShadow: dark ? "0 6px 20px rgba(0,0,0,0.45)" : "0 2px 10px rgba(34,29,23,0.14)",
        touchAction: "none",
      }}
    >
      {editable ? (
        <input
          value={node.text}
          onChange={(e) => onTextChange(e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
          placeholder={linkedItem ? linkedItem.title : "Note…"}
          style={{
            border: "none", background: "transparent", width: "100%", fontFamily: SANS, fontSize: 13,
            fontWeight: 600, color: dark ? PRESENT_INK : INK, padding: 0,
          }}
        />
      ) : (
        <div style={{ fontFamily: SANS, fontSize: dark ? 15 : 13, fontWeight: 600, color: dark ? PRESENT_INK : INK }}>
          {label || "…"}
        </div>
      )}
      {linkedItem?.notes && (
        <div style={{ fontFamily: SANS, fontSize: dark ? 12.5 : 11, color: dark ? PRESENT_MUTE : MUTE, marginTop: 4, lineHeight: 1.4 }}>
          {linkedItem.notes.slice(0, 90)}
        </div>
      )}
      {editable && (
        <button
          onClick={onRemove}
          onPointerDown={(e) => e.stopPropagation()}
          style={{ position: "absolute", top: -8, right: -8, width: 18, height: 18, borderRadius: "50%", border: `1px solid ${LINE}`, background: "#FFF", color: MUTE, cursor: "pointer", fontFamily: MONO, fontSize: 11, lineHeight: 1, padding: 0 }}
        >×</button>
      )}
    </div>
  );
}

// Freeform canvas: drag items from the picker to place them, drag existing
// nodes to reposition live. Positioning uses Pointer Events, not HTML5 DnD
// -- HTML5 DnD has no reliable touch support (a real concern for a
// tablet/phone at the dinner table) and gives coarse, browser-throttled
// feedback, wrong for continuous freeform placement. Placing a *new* node
// from the picker list is exactly what HTML5 DnD is fine at, so that half
// still uses it.
export default function PresentationCanvas({ item, items, onUpdateCanvasNodes, onClose }) {
  const [nodes, setNodes] = useState(item.canvasNodes || []);
  const [presenting, setPresenting] = useState(false);
  const canvasRef = useRef(null);
  const dragRef = useRef(null); // { id, pointerId }
  // Mirrors `nodes` synchronously (unlike a useEffect-synced ref, which
  // lags a tick behind rapid same-frame events -- pointerup can fire before
  // an effect from the preceding pointermove has flushed). Every place that
  // would otherwise call setNodes goes through setNodesSynced instead, so
  // this ref is always current the instant handlePointerUp reads it.
  const nodesRef = useRef(nodes);
  const setNodesSynced = (next) => {
    nodesRef.current = next;
    setNodes(next);
  };

  const commit = (next) => {
    setNodesSynced(next);
    onUpdateCanvasNodes(item.id, next);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const itemId = getDraggedItemId(e);
    if (!itemId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const { x, y } = percentFromEvent(e, rect);
    commit([...nodes, { ...blankNode(x, y), linkedItemId: itemId }]);
  };

  const handlePointerDown = (nodeId) => (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: nodeId, pointerId: e.pointerId };
  };

  const handlePointerMove = useCallback((e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId || !canvasRef.current) return;
    const draggedId = dragRef.current.id;
    const rect = canvasRef.current.getBoundingClientRect();
    const { x, y } = percentFromEvent(e, rect);
    setNodesSynced(nodesRef.current.map((n) => (n.id === draggedId ? { ...n, x, y } : n)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Commits the final position once, on release -- reads nodesRef (always
  // current, see setNodesSynced) rather than closing over `nodes` or using
  // a setState updater, so the Firestore write always sees the position
  // from the very last pointermove, not a stale snapshot.
  const handlePointerUp = useCallback((e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    dragRef.current = null;
    onUpdateCanvasNodes(item.id, nodesRef.current);
  }, [item.id, onUpdateCanvasNodes]);

  const removeNode = (nodeId) => commit(nodes.filter((n) => n.id !== nodeId));
  const setNodeText = (nodeId, text) => commit(nodes.map((n) => (n.id === nodeId ? { ...n, text } : n)));

  const resolvedNodes = nodes.map((n) => ({ node: n, linkedItem: n.linkedItemId ? items.find((it) => it.id === n.linkedItemId) : null }));

  const canvas = (
    <div
      ref={canvasRef}
      onDragOver={allowDrop}
      onDrop={handleDrop}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        position: "relative", width: "100%", height: presenting ? "100vh" : 480, borderRadius: presenting ? 0 : 16,
        background: presenting ? PRESENT_BG : "#FFF",
        border: presenting ? "none" : `1px dashed ${LINE}`,
        overflow: "hidden",
      }}
    >
      {resolvedNodes.length === 0 && (
        <div style={{
          position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: MONO, fontSize: 12, color: presenting ? PRESENT_MUTE : MUTE, textAlign: "center", padding: 20,
        }}>
          {presenting ? "" : "Drag items from the picker to place them anywhere on the canvas."}
        </div>
      )}
      {resolvedNodes.map(({ node, linkedItem }) => (
        <CanvasNode
          key={node.id}
          node={node}
          linkedItem={linkedItem}
          dark={presenting}
          editable={!presenting}
          onPointerDown={handlePointerDown(node.id)}
          onRemove={() => removeNode(node.id)}
          onTextChange={(text) => setNodeText(node.id, text)}
        />
      ))}
    </div>
  );

  if (presenting) {
    return (
      <div style={{ position: "fixed", inset: 0, zIndex: 100, background: PRESENT_BG }}>
        {canvas}
        <button
          onClick={() => setPresenting(false)}
          style={{
            position: "fixed", top: 16, right: 16, border: `1px solid ${PRESENT_LINE}`, background: PRESENT_CARD,
            color: PRESENT_INK, fontFamily: MONO, fontSize: 12, padding: "7px 14px", borderRadius: 10, cursor: "pointer",
          }}
        >
          Exit presentation
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "flex-start" }}>
      <Card style={{ flex: "3 1 380px", minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
          <button
            onClick={onClose}
            style={{ display: "flex", alignItems: "center", gap: 6, border: "none", background: "transparent", cursor: "pointer", fontFamily: SANS, fontSize: 13.5, fontWeight: 700, color: INK, padding: 0, minWidth: 0 }}
          >
            <IconBack width={14} height={14} style={{ flex: "none" }} /> <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{item.title}</span>
          </button>
          <Btn small primary color={GOLD} onClick={() => setPresenting(true)}>Present</Btn>
        </div>
        <Note>Drag items from the picker onto the canvas, then drag them anywhere to arrange freely. "Present" goes full-screen for the dinner-table display.</Note>
        <div style={{ marginTop: 14 }}>{canvas}</div>
      </Card>

      <div style={{ flex: "1 1 240px", minWidth: 0 }}>
        <div style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 8 }}>
          Drag onto the canvas
        </div>
        <Browse
          items={items}
          mode="picker"
          draggableItems
          onPick={(picked) => {
            const offset = (nodes.length % 10) * 4;
            commit([...nodes, { ...blankNode(20 + offset, 20 + offset), linkedItemId: picked.id }]);
          }}
        />
      </div>
    </div>
  );
}
