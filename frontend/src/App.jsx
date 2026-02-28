import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import Home from "./pages/Home";
import Onboarding from "./pages/Onboarding";
import Repository from "./pages/Repository";
import { getArtists } from "./services/api";

const nav = {
  header: {
    background: "#111",
    borderBottom: "1px solid #222",
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    height: 56,
    gap: 32,
    position: "sticky",
    top: 0,
    zIndex: 50,
  },
  logo: { fontWeight: 800, fontSize: 18, color: "#1db954", textDecoration: "none" },
  link: { color: "#aaa", textDecoration: "none", fontSize: 14, fontWeight: 500 },
  activeLink: { color: "#f0f0f0" },
};

function NavLink({ to, children }) {
  const { pathname } = useLocation();
  const active = pathname === to || (to === "/" && pathname === "/");
  return (
    <Link to={to} style={{ ...nav.link, ...(active ? nav.activeLink : {}) }}>
      {children}
    </Link>
  );
}

function AppInner() {
  const [hasArtists, setHasArtists] = useState(null);
  const { pathname } = useLocation();

  useEffect(() => {
    // Check if the user has artists to decide if onboarding is needed
    if (pathname !== "/onboarding") {
      getArtists()
        .then((r) => setHasArtists(r.data.length > 0))
        .catch(() => setHasArtists(false));
    }
  }, [pathname]);

  return (
    <>
      <header style={nav.header}>
        <Link to="/" style={nav.logo}>♫ MusicRec</Link>
        <NavLink to="/">Home</NavLink>
        <NavLink to="/repository">My Library</NavLink>
        <NavLink to="/onboarding">Setup</NavLink>
      </header>
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/repository" element={<Repository />} />
        <Route
          path="/"
          element={
            hasArtists === false ? <Onboarding /> : <Home />
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInner />
    </BrowserRouter>
  );
}
