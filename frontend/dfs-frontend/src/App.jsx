import { useState } from "react";
import Navbar from "./components/Navbar";
import FileUpload from "./components/FileUpload";
import FileList from "./components/FileList";
import NodeStatus from "./components/NodeStatus";
import "./App.css";

function App() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleUploadSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="app">
      <Navbar />
      <main className="main-container">
        <div className="dashboard-header">
          <h1>🌐 Distributed File System</h1>
          <p>Real-time monitoring of file distribution across chunk servers</p>
        </div>
        
        <div className="dashboard-grid">
          <div className="upload-section">
            <h2>📤 File Upload</h2>
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </div>
          
          <div className="nodes-section">
            <h2>🖥️ Chunk Servers Status</h2>
            <NodeStatus refreshTrigger={refreshTrigger} />
          </div>
        </div>
        
        <div className="files-section">
          <FileList refreshTrigger={refreshTrigger} />
        </div>
      </main>
    </div>
  );
}

export default App;
