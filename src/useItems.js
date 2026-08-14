import { useState, useEffect, useCallback, useRef } from "react";
import { collection, doc, setDoc, deleteDoc, updateDoc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

const ITEMS_REF = collection(db, "items");

// Live sync, not refresh-on-open -- both Presentation mode (rearranging a
// canvas live at the dinner table) and the readiness badge (should update
// the instant a lesson's blocks change) need every signed-in device to see
// changes within a second or two, the same live-sync posture as the
// household ledger app.
export function useItems(enabled) {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | forbidden | error
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | error
  const itemsRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    setStatus((s) => (s === "ready" ? "ready" : "loading"));
    const unsub = onSnapshot(
      ITEMS_REF,
      (snap) => {
        const next = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        itemsRef.current = next;
        setItems(next);
        setStatus("ready");
      },
      (err) => {
        console.error("Items sync error", err);
        setStatus(err.code === "permission-denied" ? "forbidden" : "error");
      }
    );
    return unsub;
  }, [enabled]);

  // Creates a new item or overwrites an existing one in full -- each item is
  // its own document, so there's no partial-field conflict risk worth
  // guarding against. Live positional edits (block reorder, canvas drag) use
  // updateBlocks/updateCanvasNodes below instead, so a concurrent title/notes
  // edit elsewhere can't be clobbered mid-drag.
  const saveItem = useCallback(async (item) => {
    setSaveStatus("saving");
    try {
      const { id, ...rest } = item;
      const docId = id || doc(ITEMS_REF).id;
      await setDoc(doc(ITEMS_REF, docId), { ...rest, updatedAt: Date.now() });
      setSaveStatus("idle");
      return docId;
    } catch (err) {
      console.error("Failed to save item", err);
      setSaveStatus("error");
      throw err;
    }
  }, []);

  // Deleting an item can leave dangling references behind -- a lesson block
  // or presentation node that linked to it. Cleaned up here rather than
  // left for isLessonReady/render code to filter, so "ready to teach" stays
  // an honest signal (a block whose only source was deleted must go back to
  // unsourced, not silently stay "ready" because its linkedItemIds array is
  // still non-empty).
  const deleteItem = useCallback(async (id) => {
    setSaveStatus("saving");
    try {
      await deleteDoc(doc(ITEMS_REF, id));

      const affected = (itemsRef.current || []).filter((it) => {
        if (it.id === id) return false;
        if (it.format === "lesson") return (it.blocks || []).some((b) => (b.linkedItemIds || []).includes(id));
        if (it.format === "presentation") return (it.canvasNodes || []).some((n) => n.linkedItemId === id);
        return false;
      });
      await Promise.all(affected.map((it) => {
        if (it.format === "lesson") {
          const blocks = it.blocks.map((b) => ({ ...b, linkedItemIds: (b.linkedItemIds || []).filter((i) => i !== id) }));
          return updateDoc(doc(ITEMS_REF, it.id), { blocks, updatedAt: Date.now() });
        }
        const canvasNodes = it.canvasNodes.map((n) => (n.linkedItemId === id ? { ...n, linkedItemId: null } : n));
        return updateDoc(doc(ITEMS_REF, it.id), { canvasNodes, updatedAt: Date.now() });
      }));

      setSaveStatus("idle");
    } catch (err) {
      console.error("Failed to delete item", err);
      setSaveStatus("error");
    }
  }, []);

  const updateBlocks = useCallback(async (id, blocks) => {
    try {
      await updateDoc(doc(ITEMS_REF, id), { blocks, updatedAt: Date.now() });
    } catch (err) {
      console.error("Failed to update lesson blocks", err);
      setSaveStatus("error");
    }
  }, []);

  const updateCanvasNodes = useCallback(async (id, canvasNodes) => {
    try {
      await updateDoc(doc(ITEMS_REF, id), { canvasNodes, updatedAt: Date.now() });
    } catch (err) {
      console.error("Failed to update presentation canvas", err);
      setSaveStatus("error");
    }
  }, []);

  return { items, status, saveStatus, saveItem, deleteItem, updateBlocks, updateCanvasNodes };
}
