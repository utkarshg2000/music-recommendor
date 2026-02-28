import { useState, useEffect } from "react";
import { getRecommendations } from "../services/api";
import SongCard from "../components/SongCard";
import MusicPlayer from "../components/MusicPlayer";

const styles = {
  page: { maxWidth: 800, margin: "0 auto", padding: "32px 24px 100px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  h1: { fontSize: 28, fontWeight: 800 },
  refreshBtn: {
    background: "transparent",
    border: "1px solid #444",
    borderRadius: 24,
    padding: "8px 20px",
    color: "#f0f0f0",
    cursor: "pointer",
    fontSize: 14,
  },
  grid: { display: "flex", flexDirection: "column", gap: 12 },
  empty: { textAlign: "center", color: "#666", padding: "60px 0", fontSize: 15 },
  emptyLink: { color: "#1db954", textDecoration: "none", fontWeight: 600 },
  loading: { textAlign: "center", color: "#666", padding: "60px 0" },
  error: { color: "#ff6b6b", textAlign: "center", padding: "40px 0" },
};

export default function Home() {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentSong, setCurrentSong] = useState(null);

  const fetchRecs = async () => {
    setLoading(true);
    setError("");
    try {
      const r = await getRecommendations();
      setSongs(r.data);
    } catch {
      setError("Failed to load recommendations. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecs();
  }, []);

  const handlePlay = (song) => {
    setCurrentSong((prev) => (prev?.title === song.title && prev?.artist === song.artist ? null : song));
  };

  return (
    <>
      <div style={styles.page}>
        <div style={styles.header}>
          <h1 style={styles.h1}>Your Picks</h1>
          <button style={styles.refreshBtn} onClick={fetchRecs} disabled={loading}>
            {loading ? "Loading…" : "↺ Refresh"}
          </button>
        </div>

        {loading && <div style={styles.loading}>Finding songs for you…</div>}
        {error && <div style={styles.error}>{error}</div>}

        {!loading && !error && songs.length === 0 && (
          <div style={styles.empty}>
            <p>No recommendations yet.</p>
            <p style={{ marginTop: 8 }}>
              <a href="/onboarding" style={styles.emptyLink}>Add artists or genres</a> to get started.
            </p>
          </div>
        )}

        {!loading && songs.length > 0 && (
          <div style={styles.grid}>
            {songs.map((song, i) => (
              <SongCard
                key={`${song.title}-${song.artist}-${i}`}
                song={song}
                onPlay={handlePlay}
                isPlaying={currentSong?.title === song.title && currentSong?.artist === song.artist}
              />
            ))}
          </div>
        )}
      </div>

      {currentSong && (
        <MusicPlayer song={currentSong} onClose={() => setCurrentSong(null)} />
      )}
    </>
  );
}
