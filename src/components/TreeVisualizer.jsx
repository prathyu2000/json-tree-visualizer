

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useState,
} from "react";
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";

const pathToId = (path) => path.replace(/\$/g, "root").replace(/\W/g, "_");

function buildTreeNodes(json, path = "$") {
  const nodes = [];
  const edges = [];

  function recurse(value, currentPath, parentId = null, label = null, depth = 0) {
    const id = pathToId(currentPath);
    let type = "primitive";
    if (value !== null && typeof value === "object") {
      if (Array.isArray(value)) type = "array";
      else type = "object";
    }

    const displayLabel = label ?? (currentPath === "$" ? "root" : currentPath.split(".").slice(-1)[0]);
    const node = {
      id,
      data: { label: displayLabel, path: currentPath, value },
      position: { x: depth * 220, y: nodes.length * 90 },
      style: { width: 180 },
      className: `node-${type}`,
      type,
    };
    nodes.push(node);

    if (parentId) {
      edges.push({
        id: `${parentId}__${id}`,
        source: parentId,
        target: id,
        markerEnd: { type: MarkerType.Arrow },
      });
    }

    if (type === "object") {
      Object.keys(value).forEach((k) => {
        const childPath = currentPath === "$" ? `${currentPath}.${k}` : `${currentPath}.${k}`;
        recurse(value[k], childPath, id, k, depth + 1);
      });
    } else if (type === "array") {
      value.forEach((v, i) => {
        const childPath = `${currentPath}[${i}]`;
        recurse(v, childPath, id, `[${i}]`, depth + 1);
      });
    }
  }

  recurse(json, path, null, "$", 0);
  return { nodes, edges };
}

function normalizePath(input) {
  if (!input) return "";
  let s = input.trim();
  if (s.startsWith("$.")) s = s.slice(2);
  if (s === "$") return "$";
  if (!s.startsWith("$")) s = "$." + s;
  s = s.replace(/\.\.+/g, ".");
  return s;
}

const TreeVisualizer = forwardRef(({ json }, ref) => {
  const [elements, setElements] = useState({ nodes: [], edges: [] });
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [highlightedNode, setHighlightedNode] = useState(null);
  const [message, setMessage] = useState("");

  useImperativeHandle(ref, () => ({
    reset: () => {
      setElements({ nodes: [], edges: [] });
      setHighlightedNode(null);
      setMessage("");
      if (reactFlowInstance) reactFlowInstance.fitView();
    },
    searchAndFocus: (pathString) => {
      doSearch(pathString);
    },
  }));

  useEffect(() => {
    if (!json) {
      setElements({ nodes: [], edges: [] });
      return;
    }
    const { nodes, edges } = buildTreeNodes(json, "$");
    const styledNodes = nodes.map((n) => {
      let className = "";
      if (n.className === "node-object") className = "node-card node-object";
      else if (n.className === "node-array") className = "node-card node-array";
      else className = "node-card node-prim";
      return {
        ...n,
        data: {
          ...n.data,
          rawType: n.className.replace("node-", ""),
        },
        className,
      };
    });
    setElements({ nodes: styledNodes, edges });
    setTimeout(() => {
      reactFlowInstance && reactFlowInstance.fitView();
    }, 200);
  }, [json, reactFlowInstance]);

  const onInit = useCallback((rfi) => {
    setReactFlowInstance(rfi);
  }, []);

  const onNodeClick = useCallback(
    (evt, node) => {
      const text = node.data.path;
      navigator.clipboard?.writeText(text).then(
        () => setMessage(`Path copied: ${text}`),
        () => setMessage(`Couldn't copy path`)
      );
      setHighlightedNode(node.id);
      if (reactFlowInstance) {
        const { x, y } = node.position;
        reactFlowInstance.setCenter(x + 80, y + 20, { zoom: 1.2, duration: 400 });
      }
    },
    [reactFlowInstance]
  );

  const doSearch = (query) => {
    if (!query) {
      setMessage("Enter search path");
      setHighlightedNode(null);
      return;
    }
    const q = normalizePath(query);
    const id = q.replace(/\$/g, "root").replace(/\W/g, "_");
    const found = elements.nodes.find((n) => n.id === id);
    if (found) {
      setHighlightedNode(found.id);
      setMessage("Match found: " + found.data.path);
      if (reactFlowInstance) {
        const { x, y } = found.position;
        reactFlowInstance.setCenter(x + 80, y + 20, { zoom: 1.1, duration: 400 });
      }
    } else {
      const partial = elements.nodes.find((n) => n.data.path.endsWith(q.replace(/^\$\./, "")));
      if (partial) {
        setHighlightedNode(partial.id);
        setMessage("Partial match found: " + partial.data.path);
        if (reactFlowInstance) {
          const { x, y } = partial.position;
          reactFlowInstance.setCenter(x + 80, y + 20, { zoom: 1.1, duration: 400 });
        }
      } else {
        setMessage("No match found");
        setHighlightedNode(null);
      }
    }
  };

  const zoomIn = () => reactFlowInstance && reactFlowInstance.zoomIn();
  const zoomOut = () => reactFlowInstance && reactFlowInstance.zoomOut();
  const fitView = () => reactFlowInstance && reactFlowInstance.fitView();

  const nodesWithHighlight = elements.nodes.map((n) => ({
    ...n,
    className:
      n.id === highlightedNode ? `${n.className} node-highlight` : n.className,
    data: {
      ...n.data,
      label: (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>{n.data.label}</div>
          <div style={{ fontSize: 11, opacity: 0.85 }} className="path">
            {n.data.path}
          </div>
        </div>
      ),
    },
  }));

  return (
    <>
      <div
        style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}
        className="footer-controls"
      >
        <div className="controls">
          <button onClick={zoomIn} className="small">
            Zoom In
          </button>
          <button onClick={zoomOut} className="small">
            Zoom Out
          </button>
          <button onClick={fitView} className="small">
            Fit view
          </button>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <input
            id="searchBox"
            placeholder="Search path (e.g. $.user.name or items[0].name)"
            style={{
              padding: 8,
              borderRadius: 6,
              border: "1px solid #e6e9ef",
              width: 320,
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") doSearch(e.target.value);
            }}
          />
          <button
            className="ghost"
            onClick={() =>
              doSearch(document.getElementById("searchBox").value)
            }
          >
            Search
          </button>
          <button
            className="ghost"
            onClick={() => {
              setElements({ nodes: [], edges: [] });
              setHighlightedNode(null);
              setMessage("");
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="reactflow-wrapper">
        <ReactFlow
          nodes={nodesWithHighlight}
          edges={elements.edges}
          onInit={onInit}
          onNodeClick={onNodeClick}
          fitView
        >
          <MiniMap nodeStrokeWidth={2} />
          <Controls />
          <Background gap={16} />
        </ReactFlow>
      </div>

      <div
        style={{
          marginTop: 8,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div className="message">{message}</div>
        <div className="message">
          Nodes: {elements.nodes.length} • Edges: {elements.edges.length}
        </div>
      </div>
    </>
  );
});

export default TreeVisualizer;
