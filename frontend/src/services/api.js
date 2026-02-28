import axios from "axios";

const api = axios.create({
  baseURL: "/",
  withCredentials: true,
});

// Auth
export const getAuthStatus = () => api.get("/auth/me");
export const logout = () => api.post("/auth/logout");

// Recommendations
export const getRecommendations = () => api.get("/recommendations");

// Repository - Artists
export const getArtists = () => api.get("/repository/artists");
export const addArtist = (name) => api.post("/repository/artists", { name });
export const removeArtist = (id) => api.delete(`/repository/artists/${id}`);

// Repository - Genres
export const getGenres = () => api.get("/repository/genres");
export const addGenre = (name) => api.post("/repository/genres", { name });
export const removeGenre = (id) => api.delete(`/repository/genres/${id}`);

// Repository - Songs
export const getLikedSongs = () => api.get("/repository/songs");

// Spotify Import
export const importSpotify = () => api.post("/repository/import-spotify");

// Likes
export const likeSong = (song) => api.post("/like", song);
export const unlikeSong = (id) => api.delete(`/like/${id}`);

export default api;
