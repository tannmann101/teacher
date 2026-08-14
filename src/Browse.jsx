import { useState, useMemo } from "react";
import { FORMATS } from "./constants";
import ItemCard from "./ItemCard";
import { Card, Btn, Note } from "./ui";
import { SANS, MONO, INK, MUTE, FORMAT_COLORS, softTint } from "./theme";
import { IconBack, IconPlus } from "./icons";
import { dragItemStart } from "./dnd";

function FolderTile({ format, count, onClick }) {
  const Icon = format.icon;
  const color = FORMAT_COLORS[format.id];
  return (
    <Card style={{ cursor: "pointer" }}>
      <div onClick={onClick} style={{ display: "flex", flexDirection: "column", gap: 10, minHeight: 74 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
          background: softTint(color), color,
        }}>
          <Icon width={17} height={17} />
        </div>
        <div>
          <div style={{ fontFamily: SANS, fontSize: 14.5, fontWeight: 700, color: INK }}>{format.label}</div>
          <div style={{ fontFamily: MONO, fontSize: 11, color: MUTE, marginTop: 2 }}>{count} item{count === 1 ? "" : "s"}</div>
        </div>
      </div>
    </Card>
  );
}

// Main browse screen: four format folders as tiles; drilling in shows that
// folder's items as preview cards. Doubles as the drag/click picker panel
// inside LessonBuilder/PresentationCanvas via `mode="picker"` + `onPick`.
export default function Browse({ items, onOpenItem, onCapture, mode = "browse", onPick, draggableItems, excludeIds }) {
  const [folder, setFolder] = useState(null);
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c = {};
    for (const f of FORMATS) c[f.id] = 0;
    for (const it of items || []) c[it.format] = (c[it.format] || 0) + 1;
    return c;
  }, [items]);

  const folderItems = useMemo(() => {
    if (!folder) return [];
    let list = (items || []).filter((it) => it.format === folder);
    if (excludeIds) list = list.filter((it) => !excludeIds.has(it.id));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((it) =>
        it.title.toLowerCase().includes(q) ||
        (it.notes || "").toLowerCase().includes(q) ||
        (it.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [items, folder, query, excludeIds]);

  const activeFormat = FORMATS.find((f) => f.id === folder);

  const handleCardAction = (item) => {
    if (mode === "picker") onPick?.(item);
    else onOpenItem?.(item);
  };

  const handleDragStart = (item) => (e) => dragItemStart(e, item.id);

  if (!folder) {
    return (
      <div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
          {FORMATS.map((f) => (
            <FolderTile key={f.id} format={f} count={counts[f.id] || 0} onClick={() => setFolder(f.id)} />
          ))}
        </div>
        {mode === "browse" && (!items || items.length === 0) && (
          <Note>Nothing captured yet -- use "+ Capture" to add your first item.</Note>
        )}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <button
          onClick={() => setFolder(null)}
          style={{
            display: "flex", alignItems: "center", gap: 6, border: "none", background: "transparent", cursor: "pointer",
            fontFamily: SANS, fontSize: 13.5, fontWeight: 700, color: INK, padding: 0,
          }}
        >
          <IconBack width={14} height={14} /> {activeFormat?.label}
        </button>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            style={{
              border: "1px solid #E6DCC9", borderRadius: 10, padding: "6px 9px", fontSize: 12.5,
              fontFamily: SANS, color: INK, background: "#FFF", width: 160,
            }}
          />
          {mode === "browse" && onCapture && (
            <Btn small primary onClick={() => onCapture(folder)}><IconPlus width={12} height={12} /> Capture</Btn>
          )}
        </div>
      </div>

      {folderItems.length === 0 ? (
        <Note>No items here yet.</Note>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
          {folderItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onClick={() => handleCardAction(item)}
              draggable={draggableItems}
              onDragStart={draggableItems ? handleDragStart(item) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
