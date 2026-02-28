import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addArtist, addGenre } from "../services/api";
import SpotifyConnect from "../components/SpotifyConnect";

const styles = {
  page: { maxWidth: 600, margin: "0 auto", padding: "40px 24px" },
  h1: { fontSize: 32, fontWeight: 800, marginBottom: 8 },
  sub: { color: "#aaa", marginBottom: 32, fontSize: 15 },
  section: { marginBottom: 28 },
  label: { fontWeight: 600, marginBottom: 10, display: "block", fontSize: 14 },
  row: { display: "flex", gap: 10, marginBottom: 10 },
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
    fontSize: 14,
  },
  tag: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    background: "#2a2a3e",
    borderRadius: 20,
    padding: "4px 12px",
    fontSize: 13,
    margin: "4px",
  },
  tagRemove: { background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: 14, lineHeight: 1 },
  doneBtn: {
    background: "#1db954",
    color: "#fff",
    border: "none",
    borderRadius: 30,
    padding: "14px 36px",
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer",
    marginTop: 12,
    width: "100%",
  },
  hint: { color: "#888", fontSize: 12, marginTop: 4 },
  error: { color: "#ff6b6b", fontSize: 12, marginTop: 4 },
};

function TagInput({ placeholder, onAdd }) {
  const [value, setValue] = useState("");

  const submit = () => {
    const trimmed = value.trim();
    if (trimmed) {
      onAdd(trimmed);
      setValue("");
    }
  };

  return (
    <div style={styles.row}>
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

export default function Onboarding() {
  const navigate = useNavigate();
  const [artists, setArtists] = useState([]);
  const [genres, setGenres] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addArtistLocal = (name) => {
    if (!artists.includes(name)) setArtists([...artists, name]);
  };

  const addGenreLocal = (name) => {
    if (!genres.includes(name)) setGenres([...genres, name]);
  };

  const handleDone = async () => {
    if (artists.length === 0 && genres.length === 0) {
      setError("Please add at least one artist or genre to continue.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await Promise.all([
        ...artists.map((a) => addArtist(a).catch(() => null)),
        ...genres.map((g) => addGenre(g).catch(() => null)),
      ]);
      navigate("/");
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.h1}>Welcome 🎵</h1>
      <p style={styles.sub}>Set up your music preferences to get personalised recommendations.</p>

      <SpotifyConnect onImport={() => navigate("/")} />

      <div style={styles.section}>
        <label style={styles.label}>Favourite Artists</label>
        <TagInput placeholder="e.g. Radiohead, Tame Impala…" onAdd={addArtistLocal} />
        <div>
          {artists.map((a) => (
            <span key={a} style={styles.tag}>
              {a}
              <button style={styles.tagRemove} onClick={() => setArtists(artists.filter((x) => x !== a))}>✕</button>
            </span>
          ))}
        </div>
      </div>

      <div style={styles.section}>
        <label style={styles.label}>Favourite Genres</label>
        <TagInput placeholder="e.g. indie rock, jazz, lo-fi…" onAdd={addGenreLocal} />
        <div>
          {genres.map((g) => (
            <span key={g} style={styles.tag}>
              {g}
              <button style={styles.tagRemove} onClick={() => setGenres(genres.filter((x) => x !== g))}>✕</button>
            </span>
          ))}
        </div>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <button style={styles.doneBtn} onClick={handleDone} disabled={saving}>
        {saving ? "Saving…" : "Get Recommendations →"}
      </button>
    </div>
  );
}
