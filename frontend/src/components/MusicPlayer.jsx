import { useRef, useState, useEffect } from "react";

const styles = {
  player: {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    background: "#1a1a2e",
    borderTop: "1px solid #333",
    padding: "12px 24px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    zIndex: 100,
  },
  albumArt: {
    width: 48,
    height: 48,
    borderRadius: 6,
    objectFit: "cover",
    background: "#333",
  },
  info: { flex: 1, minWidth: 0 },
  title: { fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  artist: { fontSize: 12, color: "#aaa", marginTop: 2 },
  controls: { display: "flex", alignItems: "center", gap: 12 },
  btn: {
    background: "#1db954",
    border: "none",
    borderRadius: "50%",
    width: 40,
    height: 40,
    cursor: "pointer",
    color: "#fff",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  progress: { flex: 1, maxWidth: 200, display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "#aaa" },
  bar: { flex: 1, height: 4, background: "#444", borderRadius: 2, cursor: "pointer", position: "relative" },
  fill: { height: "100%", background: "#1db954", borderRadius: 2, transition: "width 0.1s" },
  noPreview: { color: "#888", fontSize: 12 },
};

function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

export default function MusicPlayer({ song, onClose }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!song?.preview_url) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = song.preview_url;
    audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    return () => {
      audio.pause();
      audio.src = "";
      setPlaying(false);
      setCurrentTime(0);
    };
  }, [song?.preview_url]);

  if (!song) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !song.preview_url) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().then(() => setPlaying(true));
    }
  };

  const handleBarClick = (e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * duration;
  };

  return (
    <div style={styles.player}>
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.target.currentTime)}
        onDurationChange={(e) => setDuration(e.target.duration)}
        onEnded={() => setPlaying(false)}
      />
      {song.album_art ? (
        <img src={song.album_art} alt="album" style={styles.albumArt} />
      ) : (
        <div style={{ ...styles.albumArt, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>
          🎵
        </div>
      )}
      <div style={styles.info}>
        <div style={styles.title}>{song.title}</div>
        <div style={styles.artist}>{song.artist}</div>
      </div>
      {song.preview_url ? (
        <>
          <div style={styles.controls}>
            <button style={styles.btn} onClick={togglePlay}>
              {playing ? "⏸" : "▶"}
            </button>
          </div>
          <div style={styles.progress}>
            <span>{fmt(currentTime)}</span>
            <div style={styles.bar} onClick={handleBarClick}>
              <div style={{ ...styles.fill, width: duration ? `${(currentTime / duration) * 100}%` : "0%" }} />
            </div>
            <span>{fmt(duration)}</span>
          </div>
        </>
      ) : (
        <div style={styles.noPreview}>
          No preview available.{" "}
          {song.lastfm_url && (
            <a href={song.lastfm_url} target="_blank" rel="noreferrer" style={{ color: "#1db954" }}>
              Open on Last.fm
            </a>
          )}
        </div>
      )}
      <button
        onClick={onClose}
        style={{ background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: 18, marginLeft: 8 }}
      >
        ✕
      </button>
    </div>
  );
}
