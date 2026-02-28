import { useState, useEffect } from "react";
import {
  getArtists, addArtist, removeArtist,
  getGenres, addGenre, removeGenre,
  getLikedSongs, unlikeSong,
} from "../services/api";
import SpotifyConnect from "../components/SpotifyConnect";

const styles = {
  page: { maxWidth: 800, margin: "0 auto", padding: "32px 24px 60px" },
  h1: { fontSize: 28, fontWeight: 800, marginBottom: 24 },
  tabs: { display: "flex", gap: 4, marginBottom: 24, borderBottom: "1px solid #2a2a3e" },
  tab: {
    background: "none",
    border: "none",
    color: "#aaa",
    padding: "10px 20px",
    cursor: "pointer",
    fontSize: 14,
    borderBottom: "2px solid transparent",
    marginBottom: -1,
  },
  activeTab: { color: "#f0f0f0", borderBottomColor: "#1db954", fontWeight: 600 },
  addRow: { display: "flex", gap: 10, marginBottom: 20 },
  input: {
    flex: 1,
    background: "#1a1a2e",
    border: "1px solid #333",
    borderRadius: 8,
    padding: "10px 14px",
    color: "#f0f0f0",
    fontSize: 14,
    outline: "none",
  },
  addBtn: {
    background: "#1db954",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "10px 18px",
    cursor: "pointer",
    fontWeight: 600,
  },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  item: {
    background: "#1a1a2e",
    borderRadius: 10,
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  itemBody: { flex: 1 },
  itemTitle: { fontWeight: 600, fontSize: 14 },
  itemSub: { color: "#aaa", fontSize: 12, marginTop: 2 },
  removeBtn: {
    background: "none",
    border: "1px solid #444",
    borderRadius: 6,
    padding: "4px 10px",
    color: "#888",
    cursor: "pointer",
    fontSize: 12,
  },
  badge: {
    background: "#2a2a3e",
    borderRadius: 4,
    padding: "2px 8px",
    fontSize: 11,
    color: "#888",
  },
  empty: { color: "#666", textAlign: "center", padding: "32px 0" },
};

function AddInput({ placeholder, onAdd }) {
  const [value, setValue] = useState("");

  const submit = () => {
    const v = value.trim();
    if (v) { onAdd(v); setValue(""); }
  };

  return (
    <div style={styles.addRow}>
      <input
        style={styles.input}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button style={styles.addBtn} onClick={submit}>Add</button>
    </div>
  );
}

export default function Repository() {
  const [tab, setTab] = useState("artists");
  const [artists, setArtists] = useState([]);
  const [genres, setGenres] = useState([]);
  const [songs, setSongs] = useState([]);

  const load = async () => {
    const [a, g, s] = await Promise.all([
      getArtists().catch(() => ({ data: [] })),
      getGenres().catch(() => ({ data: [] })),
      getLikedSongs().catch(() => ({ data: [] })),
    ]);
    setArtists(a.data);
    setGenres(g.data);
    setSongs(s.data);
  };

  useEffect(() => { load(); }, []);

  const handleAddArtist = async (name) => {
    await addArtist(name).catch(() => null);
    load();
  };

  const handleRemoveArtist = async (id) => {
    await removeArtist(id).catch(() => null);
    load();
  };

  const handleAddGenre = async (name) => {
    await addGenre(name).catch(() => null);
    load();
  };

  const handleRemoveGenre = async (id) => {
    await removeGenre(id).catch(() => null);
    load();
  };

  const handleUnlike = async (id) => {
    await unlikeSong(id).catch(() => null);
    load();
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.h1}>Your Repository</h1>
      <SpotifyConnect onImport={load} />

      <div style={styles.tabs}>
        {[["artists", `Artists (${artists.length})`], ["genres", `Genres (${genres.length})`], ["songs", `Liked Songs (${songs.length})`]].map(
          ([key, label]) => (
            <button
              key={key}
              style={{ ...styles.tab, ...(tab === key ? styles.activeTab : {}) }}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          )
        )}
      </div>

      {tab === "artists" && (
        <>
          <AddInput placeholder="Add artist name…" onAdd={handleAddArtist} />
          <div style={styles.list}>
            {artists.length === 0 && <div style={styles.empty}>No artists yet.</div>}
            {artists.map((a) => (
              <div key={a.id} style={styles.item}>
                <div style={styles.itemBody}>
                  <div style={styles.itemTitle}>{a.name}</div>
                  <div style={styles.itemSub}>Added {new Date(a.created_at).toLocaleDateString()}</div>
                </div>
                <span style={styles.badge}>{a.source}</span>
                <button style={styles.removeBtn} onClick={() => handleRemoveArtist(a.id)}>Remove</button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "genres" && (
        <>
          <AddInput placeholder="Add genre name…" onAdd={handleAddGenre} />
          <div style={styles.list}>
            {genres.length === 0 && <div style={styles.empty}>No genres yet.</div>}
            {genres.map((g) => (
              <div key={g.id} style={styles.item}>
                <div style={styles.itemBody}>
                  <div style={styles.itemTitle}>{g.name}</div>
                </div>
                <button style={styles.removeBtn} onClick={() => handleRemoveGenre(g.id)}>Remove</button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "songs" && (
        <div style={styles.list}>
          {songs.length === 0 && <div style={styles.empty}>No liked songs yet. Like songs from the Home page!</div>}
          {songs.map((s) => (
            <div key={s.id} style={styles.item}>
              {s.album_art && (
                <img src={s.album_art} alt="art" style={{ width: 48, height: 48, borderRadius: 6, objectFit: "cover" }} />
              )}
              <div style={styles.itemBody}>
                <div style={styles.itemTitle}>{s.title}</div>
                <div style={styles.itemSub}>{s.artist}{s.genre ? ` · ${s.genre}` : ""}</div>
              </div>
              <button style={styles.removeBtn} onClick={() => handleUnlike(s.id)}>Unlike</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
