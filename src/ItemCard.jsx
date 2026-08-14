import { Card, Pill } from "./ui";
import { MONO, SANS, INK, MUTE, FORMAT_COLORS, softTint, READY, READY_SOFT, NOT_READY } from "./theme";
import { formatSingular, isLessonReady, previewText } from "./constants";

// Preview card used throughout Browse -- also doubles as a drag source when
// `draggable` is set (the Lesson Builder / Presentation Canvas picker panel).
export default function ItemCard({ item, onClick, draggable, onDragStart }) {
  const color = FORMAT_COLORS[item.format] || MUTE;
  const ready = item.format === "lesson" ? isLessonReady(item) : null;

  return (
    <Card
      style={{ cursor: onClick ? "pointer" : draggable ? "grab" : "default" }}
      draggable={draggable}
      onDragStart={onDragStart}
    >
      <div onClick={onClick} style={{ display: "grid", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Pill color={color} tint={softTint(color)}>{formatSingular(item.format)}</Pill>
          {ready !== null && (
            <Pill color={ready ? READY : NOT_READY} tint={ready ? READY_SOFT : undefined}>
              {ready ? "ready to teach" : "needs sources"}
            </Pill>
          )}
        </div>
        <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 600, color: INK, lineHeight: 1.3 }}>
          {item.title}
        </div>
        {item.source && (
          <div style={{ fontFamily: MONO, fontSize: 10.5, color: MUTE }}>{item.source}</div>
        )}
        {item.notes && (
          <div style={{ fontFamily: SANS, fontSize: 12, color: MUTE, lineHeight: 1.5 }}>
            {previewText(item)}
          </div>
        )}
      </div>
    </Card>
  );
}
