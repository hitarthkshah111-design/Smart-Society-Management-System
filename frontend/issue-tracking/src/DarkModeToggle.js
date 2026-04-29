import React, { useEffect, useState } from "react";

const DarkModeToggle = () => {
  const [dark, setDark] = useState(() => localStorage.getItem("darkMode") === "true");

  useEffect(() => {
    if (dark) {
      document.body.classList.add("dark-mode");
    } else {
      document.body.classList.remove("dark-mode");
    }
    localStorage.setItem("darkMode", dark);
  }, [dark]);

  // Apply on mount (for page refresh persistence)
  useEffect(() => {
    if (localStorage.getItem("darkMode") === "true") {
      document.body.classList.add("dark-mode");
    }
  }, []);

  return (
    <button
      onClick={() => setDark((d) => !d)}
      title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      style={{
        background: "none",
        border: "none",
        cursor: "pointer",
        fontSize: "20px",
        padding: "4px 8px",
        borderRadius: "6px",
        transition: "background 0.2s",
      }}
    >
      {dark ? "☀️" : "🌙"}
    </button>
  );
};

export default DarkModeToggle;
