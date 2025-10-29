import React, { useState, useRef } from "react";
import JsonInput from "./components/JsonInput";
import TreeVisualizer from "./components/TreeVisualizer";

export default function App() {
  const [jsonData, setJsonData] = useState(null);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState("light");
  const visualizerRef = useRef();

  const sample = `{
  "user": {
    "id": 1,
    "name": "Alice",
    "address": {
      "city": "Mumbai",
      "zip": "400001"
    },
    "friends": [
      {"id":2,"name":"Bob"},
      {"id":3,"name":"Charlie"}
    ]
  },
  "items": [
    {"name":"apple","qty":3},
    {"name":"orange","qty":2}
  ]
}`;

  const handleVisualize = (text) => {
    setError("");
    try {
      const parsed = JSON.parse(text);
      setJsonData(parsed);
    } catch (e) {
      setJsonData(null);
      setError("Invalid JSON: " + e.message);
    }
  };

  const handleClear = () => {
    setJsonData(null);
    setError("");
    if (visualizerRef.current) visualizerRef.current.reset();
  };

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next === "dark" ? "dark" : "");
  };

  return (
    <div className="app">
      <div className="panel left">
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
          <h3>JSON Input</h3>
          <div style={{display:"flex", gap:8}}>
            <button className="small ghost" onClick={toggleTheme}>{theme==="light" ? "Dark" : "Light"} Mode</button>
            <button className="small ghost" onClick={handleClear}>Clear</button>
          </div>
        </div>

        <JsonInput onVisualize={handleVisualize} placeholder={sample} />
        {error && <div className="message" style={{color:"crimson"}}>{error}</div>}

        <div style={{marginTop:10}}>
          <div className="message">Tips: Use JSON path queries like <code>$.user.address.city</code> or <code>items[0].name</code> in the search box.</div>
          <div className="message" style={{marginTop:8}}>Click nodes to copy path. Use zoom & fit controls for navigation.</div>
        </div>
      </div>

      <div className="panel right">
        <div className="header">
          <h3>JSON Tree Visualizer</h3>
          <div style={{display:"flex", gap:8, alignItems:"center"}}>
            <div className="message">Rendered tree updates on Visualize.</div>
          </div>
        </div>

        <TreeVisualizer ref={visualizerRef} json={jsonData} />
      </div>
    </div>
  );
}
