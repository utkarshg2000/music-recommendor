import { useState } from "react";
import { likeSong } from "../services/api";

const styles = {
  card: {
    background: "#1a1a2e",
    borderRadius: 12,
    padding: 16,
    display: "flex",
    gap: 16,
    alignItems: "center",
    transition: "transform 0.15s, box-shadow 0.15s",
    cursor: "pointer",
  },
  art: {
    width: 64,
    height: 64,
    borderRadius: 8,
    objectFit: "cover",
    background: "#2a2a3e",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 28,
  },
  body: { flex: 1, minWidth: 0 },
  title: { fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  artist: { color: "#aaa", fontSize: 13, marginTop: 3 },
  genre: {
    display: "inline-block",
    background: "#2a2a3e",
    borderRadius: 20,
    padding: "2px 10px",
    fontSize: 11,
    color: "#1db954",
    marginTop: 6,
  },
  actions: { display: "flex", gap: 8, flexShrink: 0 },
  playBtn: {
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
  likeBtn: {
    background: "transparent",
    border: "1px solid #444",
    borderRadius: "50%",
    width: 40,
    height: 40,
    cursor: "pointer",
    color: "#aaa",
    fontSize: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.15s",
  },
  liked: {
    background: "rgba(255, 64, 64, 0.15)",
    border: "1px solid #ff4040",
    color: "#ff4040",
  },
};

export default function SongCard({ song, onPlay, isPlaying }) {
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);

  const handleLike = async (e) => {
    e.stopPropagation();
    if (liked || liking) return;
    setLiking(true);
    try {
      await likeSong(song);
      setLiked(true);
    } catch (err) {
      if (err.response?.status === 409) setLiked(true); // already liked
    } finally {
      setLiking(false);
    }
  };

  const handlePlay = (e) => {
    e.stopPropagation();
    onPlay(song);
  };

  return (
    <div style={{ ...styles.card, boxShadow: isPlaying ? "0 0 0 2px #1db954" : "none" }}>
      {song.album_art ? (
        <img src={song.album_art} alt="album art" style={styles.art} />
      ) : (
        <div style={styles.art}>🎵</div>
      )}
      <div style={styles.body}>
        <div style={styles.title}>{song.title}</div>
        <div style={styles.artist}>{song.artist}</div>
        {song.genre && <span style={styles.genre}>{song.genre}</span>}
      </div>
      <div style={styles.actions}>
        <button style={styles.playBtn} onClick={handlePlay} title={song.preview_url ? "Play preview" : "No preview"}>
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button
          style={{ ...styles.likeBtn, ...(liked ? styles.liked : {}) }}
          onClick={handleLike}
          disabled={liking}
          title={liked ? "Liked!" : "Like this song"}
        >
          {liked ? "♥" : "♡"}
        </button>
      </div>
    </div>
  );
}
