import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, deleteDoc, getDocs, collection } from "firebase/firestore";

const testEnv = await initializeTestEnvironment({
  projectId: "demo-teacher",
  firestore: {
    rules: readFileSync("firestore.rules", "utf8"),
    host: "127.0.0.1",
    port: 8080,
  },
});

await testEnv.clearFirestore();

const tannerCtx = testEnv.authenticatedContext("uid-tanner", { email: "tannerwesgardner@gmail.com" });
const rochelleCtx = testEnv.authenticatedContext("uid-rochelle", { email: "rochelleygardner@gmail.com" });
const strangerCtx = testEnv.authenticatedContext("uid-stranger", { email: "stranger@example.com" });
const anonCtx = testEnv.unauthenticatedContext();

const tannerDb = tannerCtx.firestore();
const rochelleDb = rochelleCtx.firestore();
const strangerDb = strangerCtx.firestore();
const anonDb = anonCtx.firestore();

let failures = 0;
const check = (label, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"} - ${label}`);
  if (!ok) failures++;
};

// Mirrors isValidItem() in firestore.rules -- the shape useItems.js writes.
const validItem = (overrides = {}) => ({
  title: "Patristic reading on theosis",
  format: "reference-note",
  source: "Tradition notebook",
  notes: "Athanasius: God became man so that man might become god.",
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
});

// ── items: allow-list ────────────────────────────────────────────────────
try {
  await assertSucceeds(setDoc(doc(tannerDb, "items/item1"), validItem()));
  check("allowed account can write an item", true);
} catch (e) {
  check("allowed account can write an item", false);
  console.error(e.message);
}

try {
  const snap = await assertSucceeds(getDoc(doc(tannerDb, "items/item1")));
  check("allowed account can read", snap.data()?.title === "Patristic reading on theosis");
} catch (e) {
  check("allowed account can read", false);
  console.error(e.message);
}

try {
  await assertSucceeds(setDoc(doc(rochelleDb, "items/item2"), validItem({ title: "Anniversary poem", format: "discussion-prompt" })));
  const snap = await assertSucceeds(getDoc(doc(rochelleDb, "items/item2")));
  check("second allowed account (Rochelle) can read/write", snap.data()?.format === "discussion-prompt");
} catch (e) {
  check("second allowed account (Rochelle) can read/write", false);
  console.error(e.message);
}

try {
  const snap = await assertSucceeds(getDocs(collection(tannerDb, "items")));
  check("allowed account can list all items", snap.size === 2);
} catch (e) {
  check("allowed account can list all items", false);
  console.error(e.message);
}

try {
  await assertFails(getDoc(doc(strangerDb, "items/item1")));
  check("non-allow-listed account is rejected (read)", true);
} catch (e) {
  check("non-allow-listed account is rejected (read)", false);
}
try {
  await assertFails(setDoc(doc(strangerDb, "items/item3"), validItem()));
  check("non-allow-listed account is rejected (write)", true);
} catch (e) {
  check("non-allow-listed account is rejected (write)", false);
}

try {
  await assertFails(getDoc(doc(anonDb, "items/item1")));
  check("unauthenticated access is rejected", true);
} catch (e) {
  check("unauthenticated access is rejected", false);
}

// ── items: schema validation ─────────────────────────────────────────────
try {
  const { format: _format, ...missingFormat } = validItem();
  await assertFails(setDoc(doc(tannerDb, "items/item4"), missingFormat));
  check("write missing a required field is rejected", true);
} catch (e) {
  check("write missing a required field is rejected", false);
}

try {
  await assertFails(setDoc(doc(tannerDb, "items/item5"), validItem({ format: "not-a-real-format" })));
  check("write with an invalid format is rejected", true);
} catch (e) {
  check("write with an invalid format is rejected", false);
}

try {
  await assertFails(setDoc(doc(tannerDb, "items/item6"), validItem({ title: 12345 })));
  check("write with a wrong-typed title is rejected", true);
} catch (e) {
  check("write with a wrong-typed title is rejected", false);
}
try {
  await assertFails(setDoc(doc(tannerDb, "items/item7"), validItem({ updatedAt: "not-a-number" })));
  check("write with a wrong-typed updatedAt is rejected", true);
} catch (e) {
  check("write with a wrong-typed updatedAt is rejected", false);
}

try {
  await assertSucceeds(setDoc(doc(tannerDb, "items/item8"), validItem({ format: "lesson" })));
  check("write with each format value in vocabulary is allowed (lesson)", true);
  await assertSucceeds(setDoc(doc(tannerDb, "items/item9"), validItem({ format: "presentation" })));
  check("write with each format value in vocabulary is allowed (presentation)", true);
} catch (e) {
  check("write with each format value in vocabulary is allowed", false);
  console.error(e.message);
}

// tags is optional, must be a list when present
try {
  await assertSucceeds(setDoc(doc(tannerDb, "items/item10"), validItem({ tags: ["poetry", "advent"] })));
  check("write with a valid tags list is allowed", true);
} catch (e) {
  check("write with a valid tags list is allowed", false);
  console.error(e.message);
}
try {
  await assertFails(setDoc(doc(tannerDb, "items/item11"), validItem({ tags: "poetry" })));
  check("write with a wrong-typed tags is rejected", true);
} catch (e) {
  check("write with a wrong-typed tags is rejected", false);
}

// blocks is optional (lesson outline), must be a list when present
try {
  await assertSucceeds(setDoc(doc(tannerDb, "items/item12"), validItem({
    format: "lesson",
    blocks: [{ id: "b1", text: "Intro", linkedItemIds: ["item1"] }],
  })));
  check("write with a valid blocks list is allowed", true);
} catch (e) {
  check("write with a valid blocks list is allowed", false);
  console.error(e.message);
}
try {
  await assertFails(setDoc(doc(tannerDb, "items/item13"), validItem({ format: "lesson", blocks: "not-a-list" })));
  check("write with a wrong-typed blocks is rejected", true);
} catch (e) {
  check("write with a wrong-typed blocks is rejected", false);
}

// canvasNodes is optional (presentation layout), must be a list when present
try {
  await assertSucceeds(setDoc(doc(tannerDb, "items/item14"), validItem({
    format: "presentation",
    canvasNodes: [{ id: "n1", x: 40, y: 60, text: "", linkedItemId: "item1", color: null }],
  })));
  check("write with a valid canvasNodes list is allowed", true);
} catch (e) {
  check("write with a valid canvasNodes list is allowed", false);
  console.error(e.message);
}
try {
  await assertFails(setDoc(doc(tannerDb, "items/item15"), validItem({ format: "presentation", canvasNodes: "not-a-list" })));
  check("write with a wrong-typed canvasNodes is rejected", true);
} catch (e) {
  check("write with a wrong-typed canvasNodes is rejected", false);
}

try {
  await assertSucceeds(deleteDoc(doc(tannerDb, "items/item1")));
  const snap = await getDoc(doc(rochelleDb, "items/item1"));
  check("allowed account can delete an item", !snap.exists());
} catch (e) {
  check("allowed account can delete an item", false);
  console.error(e.message);
}

// ── threads + messages ───────────────────────────────────────────────────
const validThread = (overrides = {}) => ({
  title: "2026-08-13",
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
});
const validMessage = (overrides = {}) => ({
  text: "What struck you about tonight's reading?",
  senderEmail: "tannerwesgardner@gmail.com",
  createdAt: Date.now(),
  ...overrides,
});

try {
  await assertSucceeds(setDoc(doc(tannerDb, "threads/t1"), validThread()));
  check("allowed account can create a thread", true);
} catch (e) {
  check("allowed account can create a thread", false);
  console.error(e.message);
}
try {
  await assertFails(setDoc(doc(strangerDb, "threads/t2"), validThread()));
  check("non-allow-listed account cannot create a thread", true);
} catch (e) {
  check("non-allow-listed account cannot create a thread", false);
}
try {
  await assertFails(setDoc(doc(tannerDb, "threads/t3"), { title: "", createdAt: Date.now(), updatedAt: Date.now() }));
  check("thread with an empty title is rejected", true);
} catch (e) {
  check("thread with an empty title is rejected", false);
}

try {
  await assertSucceeds(setDoc(doc(tannerDb, "threads/t1/messages/m1"), validMessage()));
  check("allowed account can post a message", true);
} catch (e) {
  check("allowed account can post a message", false);
  console.error(e.message);
}
try {
  const snap = await assertSucceeds(getDocs(collection(rochelleDb, "threads/t1/messages")));
  check("allowed account can read messages", snap.size === 1);
} catch (e) {
  check("allowed account can read messages", false);
  console.error(e.message);
}
try {
  await assertFails(setDoc(doc(strangerDb, "threads/t1/messages/m2"), validMessage()));
  check("non-allow-listed account cannot post a message", true);
} catch (e) {
  check("non-allow-listed account cannot post a message", false);
}
try {
  const { text: _text, ...missingText } = validMessage();
  await assertFails(setDoc(doc(tannerDb, "threads/t1/messages/m3"), missingText));
  check("message missing required field is rejected", true);
} catch (e) {
  check("message missing required field is rejected", false);
}
try {
  await assertFails(setDoc(doc(tannerDb, "threads/t1/messages/m1"), validMessage({ text: "edited" })));
  check("an existing message cannot be overwritten (append-only)", true);
} catch (e) {
  check("an existing message cannot be overwritten (append-only)", false);
}
try {
  await assertFails(deleteDoc(doc(tannerDb, "threads/t1/messages/m1")));
  check("a message cannot be deleted", true);
} catch (e) {
  check("a message cannot be deleted", false);
}

await testEnv.cleanup();

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log("\nAll checks passed.");
}
