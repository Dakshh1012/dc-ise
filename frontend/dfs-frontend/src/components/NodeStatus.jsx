import { useEffect, useState } from "react";
import axios from "axios";
import "./NodeStatus.css";

export default function NodeStatus({ refreshTrigger }) {
  const [nodes, setNodes] = useState([
    { id: "node-1", url: "http://localhost:8001", status: "checking", load: 0, chunks: 0 },
    { id: "node-2", url: "http://localhost:8002", status: "checking", load: 0, chunks: 0 },
    { id: "node-3", url: "http://localhost:8003", status: "checking", load: 0, chunks: 0 },
  ]);

  const checkNodeHealth = async (node) => {
    try {
      const response = await axios.get(`${node.url}/health`, { timeout: 2000 });
      return {
        ...node,
        status: "online",
        load: Math.random() * 100, // Simulated load
        chunks: Math.floor(Math.random() * 50) + 1, // Simulated chunk count
        lastSeen: new Date().toLocaleTimeString()
      };
    } catch (error) {
      return {
        ...node,
        status: "offline",
        load: 0,
        chunks: 0,
        lastSeen: "N/A"
      };
    }
  };

  const checkAllNodes = async () => {
    const updatedNodes = await Promise.all(
      nodes.map(node => checkNodeHealth(node))
    );
    setNodes(updatedNodes);
  };

  useEffect(() => {
    checkAllNodes();
    const interval = setInterval(checkAllNodes, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, [refreshTrigger]);

  const getStatusColor = (status) => {
    switch(status) {
      case "online": return "#4ade80";
      case "offline": return "#f87171";
      case "checking": return "#fbbf24";
      default: return "#6b7280";
    }
  };

  return (
    <div className="node-status">
      <div className="nodes-grid">
        {nodes.map((node) => (
          <div key={node.id} className="node-card">
            <div className="node-header">
              <div 
                className="status-indicator" 
                style={{ backgroundColor: getStatusColor(node.status) }}
              ></div>
              <h3>{node.id}</h3>
            </div>
            
            <div className="node-info">
              <p><strong>URL:</strong> {node.url}</p>
              <p><strong>Status:</strong> 
                <span className={`status-text ${node.status}`}>
                  {node.status.toUpperCase()}
                </span>
              </p>
              <p><strong>Chunks Stored:</strong> {node.chunks}</p>
              <p><strong>CPU Load:</strong> {node.load.toFixed(1)}%</p>
              <p><strong>Last Seen:</strong> {node.lastSeen}</p>
            </div>
            
            {node.status === "online" && (
              <div className="load-bar">
                <div 
                  className="load-fill" 
                  style={{ width: `${node.load}%` }}
                ></div>
              </div>
            )}
          </div>
        ))}
      </div>
      
      <div className="cluster-stats">
        <div className="stat-card">
          <h4>Total Nodes</h4>
          <span className="stat-value">{nodes.length}</span>
        </div>
        <div className="stat-card">
          <h4>Online Nodes</h4>
          <span className="stat-value online">
            {nodes.filter(n => n.status === "online").length}
          </span>
        </div>
        <div className="stat-card">
          <h4>Total Chunks</h4>
          <span className="stat-value">
            {nodes.reduce((sum, n) => sum + n.chunks, 0)}
          </span>
        </div>
        <div className="stat-card">
          <h4>Avg Load</h4>
          <span className="stat-value">
            {(nodes.reduce((sum, n) => sum + n.load, 0) / nodes.length).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}