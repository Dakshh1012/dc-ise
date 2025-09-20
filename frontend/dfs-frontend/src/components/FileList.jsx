import { useEffect, useState } from "react";
import axios from "axios";
import "./FileList.css";

export default function FileList({ refreshTrigger }) {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Mock function to simulate getting file distribution info
  const getFileDistribution = (file) => {
    const nodes = ["node-1", "node-2", "node-3"];
    const chunkCount = Math.floor(file.size / 1024) + 1; // Simulate chunks
    const replicationFactor = 2;
    
    const chunks = Array.from({ length: chunkCount }, (_, i) => {
      const replicas = Array.from({ length: replicationFactor }, (_, j) => 
        nodes[(i + j) % nodes.length]
      );
      return {
        index: i,
        size: i === chunkCount - 1 ? file.size % 1024 || 1024 : 1024,
        replicas: replicas,
        checksum: `hash_${Math.random().toString(36).substr(2, 8)}`
      };
    });
    
    return { chunks, replicationFactor, totalNodes: nodes.length };
  };

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://localhost:8001/files");
      const filesWithDistribution = res.data.map(file => ({
        ...file,
        distribution: getFileDistribution(file)
      }));
      setFiles(filesWithDistribution);
    } catch (err) {
      console.error("Failed to fetch files:", err);
      // Show mock data for demonstration
      setFiles([
        {
          id: "1",
          name: "document.pdf",
          size: 5120,
          status: "stored",
          distribution: getFileDistribution({ size: 5120 })
        },
        {
          id: "2", 
          name: "image.jpg",
          size: 2048,
          status: "stored",
          distribution: getFileDistribution({ size: 2048 })
        }
      ]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchFiles();
  }, [refreshTrigger]);

  const getNodeColor = (nodeName) => {
    const colors = {
      "node-1": "#3b82f6",
      "node-2": "#10b981", 
      "node-3": "#f59e0b"
    };
    return colors[nodeName] || "#6b7280";
  };

  return (
    <div className="file-list">
      <div className="file-list-header">
        <h2>📂 Distributed File Storage</h2>
        <p>Files are automatically chunked and replicated across multiple nodes</p>
      </div>

      {loading ? (
        <div className="loading">Loading files...</div>
      ) : (
        <div className="files-container">
          <div className="files-grid">
            {files.map((file) => (
              <div 
                key={file.id} 
                className={`file-card ${selectedFile?.id === file.id ? 'selected' : ''}`}
                onClick={() => setSelectedFile(file)}
              >
                <div className="file-icon">📄</div>
                <div className="file-info">
                  <h3>{file.name}</h3>
                  <p className="file-size">{(file.size / 1024).toFixed(2)} KB</p>
                  <div className="file-stats">
                    <span className="stat">
                      🧩 {file.distribution.chunks.length} chunks
                    </span>
                    <span className="stat">
                      🔄 {file.distribution.replicationFactor}x replicated
                    </span>
                  </div>
                  <div className="replica-indicators">
                    {[...new Set(file.distribution.chunks.flatMap(c => c.replicas))].map(node => (
                      <div 
                        key={node}
                        className="replica-dot"
                        style={{ backgroundColor: getNodeColor(node) }}
                        title={`Stored on ${node}`}
                      ></div>
                    ))}
                  </div>
                </div>
                <div className="file-actions">
                  <a 
                    href={`http://localhost:8001/download/${file.id}`} 
                    download
                    className="download-btn"
                    onClick={(e) => e.stopPropagation()}
                  >
                    ⬇️ Download
                  </a>
                </div>
              </div>
            ))}
          </div>

          {selectedFile && (
            <div className="file-details">
              <h3>📊 Distribution Details: {selectedFile.name}</h3>
              <div className="distribution-info">
                <div className="summary">
                  <div className="summary-item">
                    <strong>Total Size:</strong> {(selectedFile.size / 1024).toFixed(2)} KB
                  </div>
                  <div className="summary-item">
                    <strong>Chunks:</strong> {selectedFile.distribution.chunks.length}
                  </div>
                  <div className="summary-item">
                    <strong>Replication Factor:</strong> {selectedFile.distribution.replicationFactor}
                  </div>
                  <div className="summary-item">
                    <strong>Total Replicas:</strong> {selectedFile.distribution.chunks.length * selectedFile.distribution.replicationFactor}
                  </div>
                </div>
                
                <div className="chunks-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Chunk #</th>
                        <th>Size (bytes)</th>
                        <th>Checksum</th>
                        <th>Replica Locations</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedFile.distribution.chunks.map((chunk) => (
                        <tr key={chunk.index}>
                          <td>#{chunk.index + 1}</td>
                          <td>{chunk.size}</td>
                          <td className="checksum">{chunk.checksum}</td>
                          <td className="replicas">
                            {chunk.replicas.map(node => (
                              <span 
                                key={node}
                                className="replica-tag"
                                style={{ backgroundColor: getNodeColor(node) }}
                              >
                                {node}
                              </span>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}