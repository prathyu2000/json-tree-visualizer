import React, { useState } from "react";

export default function JsonInput({ onVisualize, placeholder }) {
  const [text, setText] = useState(placeholder || "");
  const [search, setSearch] = useState("");
  const [onSearchCallback, setOnSearchCallback] = useState(null);

  const handleVisualize = () => {
    onVisualize(text);
  };

  return (
    <>
      <textarea
        className="json-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste JSON here..."
      />

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleVisualize}>Visualize</button>
          <button
            className="ghost"
            onClick={() => {
              setText(placeholder || "");
            }}
          >
            Load Sample
          </button>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <input
            placeholder="Search JSON path (e.g. $.user.name)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "7px 8px", borderRadius: 6, border: "1px solid #e6e9ef" }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && onSearchCallback) onSearchCallback(search);
            }}
          />
          <button className="ghost" onClick={() => onSearchCallback && onSearchCallback(search)}>
            Search
          </button>
        </div>
      </div>
    </>
  );
}