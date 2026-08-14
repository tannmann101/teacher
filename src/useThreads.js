import { useState, useEffect, useCallback } from "react";
import { collection, doc, setDoc, addDoc, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "./firebase";

const THREADS_REF = collection(db, "threads");
const messagesRef = (threadId) => collection(db, "threads", threadId, "messages");

// One thread per sit-down session -- a new thread each time, never a
// continuous stream, never grouped by topic. Live sync so both signed-in
// devices see a new session/message within a second or two.
export function useThreads(enabled) {
  const [threads, setThreads] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | forbidden | error

  useEffect(() => {
    if (!enabled) return;
    setStatus((s) => (s === "ready" ? "ready" : "loading"));
    const unsub = onSnapshot(
      THREADS_REF,
      (snap) => {
        setThreads(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setStatus("ready");
      },
      (err) => {
        console.error("Threads sync error", err);
        setStatus(err.code === "permission-denied" ? "forbidden" : "error");
      }
    );
    return unsub;
  }, [enabled]);

  const createThread = useCallback(async () => {
    const now = Date.now();
    const title = new Date(now).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
    const ref = await addDoc(THREADS_REF, { title, createdAt: now, updatedAt: now });
    return ref.id;
  }, []);

  return { threads, status, createThread };
}

// Messages are append-only (see firestore.rules) -- edit/delete aren't
// offered anywhere in the UI, matching that posture.
export function useMessages(threadId) {
  const [messages, setMessages] = useState(null);

  useEffect(() => {
    if (!threadId) return;
    const q = query(messagesRef(threadId), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, (err) => console.error("Messages sync error", err));
    return unsub;
  }, [threadId]);

  const sendMessage = useCallback(async (text, senderEmail) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    await addDoc(messagesRef(threadId), { text: trimmed, senderEmail, createdAt: Date.now() });
    await setDoc(doc(db, "threads", threadId), { updatedAt: Date.now() }, { merge: true });
  }, [threadId]);

  return { messages, sendMessage };
}
