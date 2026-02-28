import { useEffect, useState } from "react";
import { getAuthStatus, importSpotify, logout } from "../services/api";

const styles = {
  box: {
    background: "#1a1a2e",
    borderRadius: 12,
    padding: "16px 20px",
    display: "flex",
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  spotifyBtn: {
    background: "#1db954",
    color: "#fff",
    border: "none",
    borderRadius: 24,
    padding: "10px 20px",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 14,
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  secondaryBtn: {
    background: "transparent",
    color: "#1db954",
    border: "1px solid #1db954",
    borderRadius: 24,
    padding: "8px 16px",
    cursor: "pointer",
    fontSize: 13,
  },
  logoutBtn: {
    background: "transparent",
    color: "#888",
    border: "1px solid #444",
    borderRadius: 24,
    padding: "8px 16px",
    cursor: "pointer",
    fontSize: 13,
    marginLeft: "auto",
  },
  status: { fontSize: 14, color: "#aaa" },
  name: { fontWeight: 600, color: "#f0f0f0" },
  msg: { fontSize: 12, color: "#1db954", marginTop: 4 },
};

export default function SpotifyConnect({ onImport }) {
  const [auth, setAuth] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  useEffect(() => {
    getAuthStatus()
      .then((r) => setAuth(r.data))
      .catch(() => setAuth({ connected: false }));
  }, []);

  const handleConnect = () => {
    window.location.href = "/auth/spotify/login";
  };

  const handleImport = async () => {
    setImporting(true);
    setImportResult(null);
    try {
      const r = await importSpotify();
      setImportResult(r.data);
      if (onImport) onImport();
    } catch {
      setImportResult({ error: "Import failed. Make sure Spotify is connected." });
    } finally {
      setImporting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setAuth({ connected: false });
  };

  if (!auth) return null;

  return (
    <div style={styles.box}>
      <span style={{ fontSize: 28 }}>🎧</span>
      {auth.connected ? (
        <>
          <div>
            <div style={styles.name}>{auth.display_name || auth.spotify_user}</div>
            <div style={styles.status}>Connected to Spotify</div>
            {importResult && !importResult.error && (
              <div style={styles.msg}>
                Imported {importResult.imported_artists} artists &amp; {importResult.imported_songs} songs
              </div>
            )}
            {importResult?.error && <div style={{ ...styles.msg, color: "#ff6b6b" }}>{importResult.error}</div>}
          </div>
          <button style={styles.secondaryBtn} onClick={handleImport} disabled={importing}>
            {importing ? "Importing..." : "Import Liked Songs"}
          </button>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Disconnect
          </button>
        </>
      ) : (
        <>
          <div style={styles.status}>Connect Spotify to import your liked songs</div>
          <button style={styles.spotifyBtn} onClick={handleConnect}>
            <span>♫</span> Connect Spotify
          </button>
        </>
      )}
    </div>
  );
}
