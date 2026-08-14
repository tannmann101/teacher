import { useState, useCallback } from "react";
import { signOut } from "firebase/auth";
import AuthGate, { useAuthUser } from "./AuthGate";
import { auth } from "./firebase";
import { useItems } from "./useItems";
import { useThreads } from "./useThreads";
import { SANS, MONO, PAGE, INK, MUTE, TEAL, BRICK, LINE, RADIUS_SM } from "./theme";
import { GlobalStyle, Btn, Modal, TabBar } from "./ui";
import { IconPlus, IconBrowse, IconDiscuss } from "./icons";
import Browse from "./Browse";
import ItemForm from "./ItemForm";
import ItemDetail from "./ItemDetail";
import LessonBuilder from "./LessonBuilder";
import PresentationCanvas from "./PresentationCanvas";
import Discuss from "./Discuss";
import ThreadView from "./ThreadView";

// Reads/writes a query param (`?item=<id>` or `?thread=<id>`) so a specific
// item/thread is directly linkable -- e.g. from a future Secretary
// deep-link -- without adding a routing dependency.
function useDeepLinkParam(param) {
  const [value, setValue] = useState(() => new URLSearchParams(window.location.search).get(param));

  const select = useCallback((id) => {
    setValue(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set(param, id);
    else url.searchParams.delete(param);
    window.history.replaceState(null, "", url);
  }, [param]);

  return [value, select];
}

const TABS = [
  { id: "browse", label: "Browse", icon: <IconBrowse /> },
  { id: "discuss", label: "Discuss", icon: <IconDiscuss /> },
];

function Shell({ user }) {
  const { items, status, saveStatus, saveItem, deleteItem, updateBlocks, updateCanvasNodes } = useItems(true);
  const { threads, createThread } = useThreads(true);
  const [capturing, setCapturing] = useState(null); // null = closed, otherwise { defaultFormat }
  const [selectedId, selectItem] = useDeepLinkParam("item");
  const [threadId, selectThread] = useDeepLinkParam("thread");
  const [builderItemId, setBuilderItemId] = useState(null);
  const [presentationItemId, setPresentationItemId] = useState(null);
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get("thread") ? "discuss" : "browse"));

  if (status === "forbidden") {
    return <AuthGate user={user} forbidden />;
  }

  const selectedItem = selectedId ? (items || []).find((it) => it.id === selectedId) : null;
  const builderItem = builderItemId ? (items || []).find((it) => it.id === builderItemId) : null;
  const presentationItem = presentationItemId ? (items || []).find((it) => it.id === presentationItemId) : null;
  const selectedThread = threadId ? (threads || []).find((t) => t.id === threadId) : null;

  const handleCapture = async (item) => {
    await saveItem(item);
    setCapturing(null);
  };

  const handleDelete = async (id) => {
    await deleteItem(id);
    selectItem(null);
  };

  const handleNewThread = async () => {
    const id = await createThread();
    selectThread(id);
  };

  return (
    <div style={{ minHeight: "100vh", background: PAGE, fontFamily: SANS }}>
      <GlobalStyle />
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 18px 60px" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: TEAL }} />
            <h1 style={{ fontFamily: SANS, fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em", color: INK, margin: 0 }}>Teacher</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: MONO, fontSize: 11, color: MUTE }}>{user.email}</span>
            <button
              onClick={() => signOut(auth)}
              style={{ border: `1px solid ${LINE}`, background: "transparent", color: MUTE, fontFamily: MONO, fontSize: 11, padding: "5px 10px", borderRadius: RADIUS_SM, cursor: "pointer" }}
            >
              sign out
            </button>
          </div>
        </header>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
          <TabBar tabs={TABS} active={tab} onChange={setTab} />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {saveStatus === "saving" && <span style={{ fontFamily: MONO, fontSize: 11, color: MUTE }}>saving…</span>}
            {saveStatus === "error" && <span style={{ fontFamily: MONO, fontSize: 11, color: BRICK }}>save failed</span>}
            {tab === "browse" && (
              <Btn small primary color={TEAL} onClick={() => setCapturing({ defaultFormat: undefined })}>
                <IconPlus width={12} height={12} /> Capture
              </Btn>
            )}
          </div>
        </div>

        {tab === "discuss" ? (
          selectedThread ? (
            <ThreadView thread={selectedThread} currentUserEmail={user.email} onClose={() => selectThread(null)} />
          ) : (
            <Discuss threads={threads} onOpenThread={selectThread} onNewThread={handleNewThread} />
          )
        ) : status === "loading" && !items ? (
          <div style={{ fontFamily: MONO, fontSize: 12.5, color: MUTE, padding: "30px 4px" }}>loading…</div>
        ) : status === "error" ? (
          <div style={{ fontFamily: MONO, fontSize: 12.5, color: BRICK, padding: "30px 4px" }}>Couldn't load your library.</div>
        ) : builderItem ? (
          <LessonBuilder
            item={builderItem}
            items={items || []}
            onUpdateBlocks={updateBlocks}
            onClose={() => setBuilderItemId(null)}
          />
        ) : presentationItem ? (
          <PresentationCanvas
            item={presentationItem}
            items={items || []}
            onUpdateCanvasNodes={updateCanvasNodes}
            onClose={() => setPresentationItemId(null)}
          />
        ) : (
          <Browse
            items={items || []}
            onOpenItem={(item) => selectItem(item.id)}
            onCapture={(defaultFormat) => setCapturing({ defaultFormat })}
          />
        )}

        {capturing && (
          <Modal onClose={() => setCapturing(null)} wide>
            <ItemForm
              defaultFormat={capturing.defaultFormat}
              onSave={handleCapture}
              onCancel={() => setCapturing(null)}
            />
          </Modal>
        )}

        {selectedItem && (
          <ItemDetail
            item={selectedItem}
            onSave={saveItem}
            onDelete={handleDelete}
            onClose={() => selectItem(null)}
            onOpenBuilder={(item) => { selectItem(null); setBuilderItemId(item.id); }}
            onOpenPresentation={(item) => { selectItem(null); setPresentationItemId(item.id); }}
          />
        )}
      </div>
    </div>
  );
}

export default function App() {
  const user = useAuthUser();
  return (
    <AuthGate user={user}>
      {user && <Shell user={user} />}
    </AuthGate>
  );
}
