import { useState } from "react";
import Browse from "./Browse";
import { Card, Btn, Pill, Note } from "./ui";
import { SANS, MONO, INK, MUTE, LINE, TEAL, TEAL_SOFT, READY, READY_SOFT, NOT_READY } from "./theme";
import { blankBlock, isLessonReady } from "./constants";
import { dragBlockStart, allowDrop, getDraggedItemId, getDraggedBlockIndex, moveInArray } from "./dnd";
import { IconBack } from "./icons";

function BlockRow({ block, index, items, dragOver, onDragStart, onDragOver, onDrop, onDragLeave, onTextChange, onRemoveLink, onRemove }) {
  const linked = block.linkedItemIds.map((id) => items.find((it) => it.id === id)).filter(Boolean);
  return (
    <div
      onDragOver={(e) => { allowDrop(e); onDragOver(index); }}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop(e, index)}
      style={{
        border: `1px dashed ${dragOver ? TEAL : LINE}`, borderRadius: 12, padding: 10,
        background: dragOver ? TEAL_SOFT : "#FFF", transition: "background 120ms ease, border-color 120ms ease",
      }}
    >
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <span
          draggable
          onDragStart={(e) => onDragStart(e, index)}
          title="Drag to reorder"
          style={{ cursor: "grab", color: MUTE, fontFamily: MONO, fontSize: 13, padding: "6px 2px", userSelect: "none" }}
        >⠿</span>
        <div style={{ flex: 1 }}>
          <input
            value={block.text}
            onChange={(e) => onTextChange(index, e.target.value)}
            placeholder={`Point ${index + 1}…`}
            style={{
              border: "none", borderBottom: `1px solid ${LINE}`, borderRadius: 0, padding: "4px 2px", fontSize: 14,
              fontFamily: SANS, color: INK, width: "100%", background: "transparent", fontWeight: 600,
            }}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, minHeight: 22 }}>
            {linked.length === 0 ? (
              <span style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE }}>Drag a source here from the picker →</span>
            ) : linked.map((it) => (
              <Pill key={it.id} color={TEAL} tint={TEAL_SOFT}>
                {it.title} <span onClick={() => onRemoveLink(index, it.id)} style={{ cursor: "pointer", marginLeft: 5 }}>×</span>
              </Pill>
            ))}
          </div>
        </div>
        <button
          onClick={() => onRemove(index)}
          title="Remove block"
          style={{ border: "none", background: "transparent", color: MUTE, cursor: "pointer", fontFamily: MONO, fontSize: 14, padding: "4px 6px" }}
        >×</button>
      </div>
    </div>
  );
}

// Drag-and-drop outline builder: drag items in from the picker panel to
// link them as sources, drag a block's handle to reorder the outline.
// Writes go straight to Firestore via onUpdateBlocks (updateDoc on just the
// `blocks` field) so a concurrent title/notes edit elsewhere isn't clobbered.
export default function LessonBuilder({ item, items, onUpdateBlocks, onClose }) {
  const [blocks, setBlocks] = useState(item.blocks || []);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const commit = (next) => {
    setBlocks(next);
    onUpdateBlocks(item.id, next);
  };

  const addBlock = () => commit([...blocks, blankBlock()]);
  const removeBlock = (index) => commit(blocks.filter((_, i) => i !== index));
  const setText = (index, text) => commit(blocks.map((b, i) => (i === index ? { ...b, text } : b)));
  const removeLink = (index, itemId) =>
    commit(blocks.map((b, i) => (i === index ? { ...b, linkedItemIds: b.linkedItemIds.filter((id) => id !== itemId) } : b)));

  const handleBlockDrop = (e, index) => {
    e.preventDefault();
    setDragOverIndex(null);
    const blockIndex = getDraggedBlockIndex(e);
    if (blockIndex !== null && !Number.isNaN(blockIndex)) {
      if (blockIndex !== index) commit(moveInArray(blocks, blockIndex, index));
      return;
    }
    const itemId = getDraggedItemId(e);
    if (itemId) {
      commit(blocks.map((b, i) =>
        i === index && !b.linkedItemIds.includes(itemId) ? { ...b, linkedItemIds: [...b.linkedItemIds, itemId] } : b
      ));
    }
  };

  const ready = isLessonReady({ ...item, blocks });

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
          <Pill color={ready ? READY : NOT_READY} tint={ready ? READY_SOFT : undefined}>
            {ready ? "ready to teach" : "needs sources"}
          </Pill>
        </div>
        <Note>Drag reference notes, discussion prompts, or other material in from the picker to build the outline.</Note>

        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {blocks.map((block, index) => (
            <BlockRow
              key={block.id}
              block={block}
              index={index}
              items={items}
              dragOver={dragOverIndex === index}
              onDragStart={dragBlockStart}
              onDragOver={setDragOverIndex}
              onDragLeave={() => setDragOverIndex(null)}
              onDrop={handleBlockDrop}
              onTextChange={setText}
              onRemoveLink={removeLink}
              onRemove={removeBlock}
            />
          ))}
        </div>

        <div style={{ marginTop: 14, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
          <Btn onClick={addBlock} color={TEAL}>+ Add point</Btn>
        </div>
      </Card>

      <div style={{ flex: "1 1 240px", minWidth: 0 }}>
        <div style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 8 }}>
          Drag onto a point, or click to add as a new point
        </div>
        <Browse
          items={items}
          mode="picker"
          draggableItems
          onPick={(picked) => commit([...blocks, { ...blankBlock(), linkedItemIds: [picked.id] }])}
        />
      </div>
    </div>
  );
}
