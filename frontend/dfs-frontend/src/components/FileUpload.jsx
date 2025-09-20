import { useState } from "react";
import axios from "axios";
import "./FileUpload.css";

export default function FileUpload({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [distributionSteps, setDistributionSteps] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setProgress(0);
    setDistributionSteps([]);
    setCurrentStep(0);
  };

  const simulateDistributionSteps = (file) => {
    const chunkCount = Math.ceil(file.size / (1024 * 1024)); // 1MB chunks
    const nodes = ["node-1", "node-2", "node-3"];
    
    const steps = [
      { step: 1, message: "Analyzing file and calculating chunks...", progress: 10 },
      { step: 2, message: `Splitting file into ${chunkCount} chunks...`, progress: 25 },
      { step: 3, message: "Generating checksums for data integrity...", progress: 40 },
      { step: 4, message: "Selecting optimal nodes for distribution...", progress: 55 },
      { step: 5, message: "Uploading chunks to primary nodes...", progress: 70 },
      { step: 6, message: "Creating replicas for fault tolerance...", progress: 85 },
      { step: 7, message: "Updating metadata and finalizing...", progress: 100 }
    ];
    
    return steps;
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    const steps = simulateDistributionSteps(file);
    setDistributionSteps(steps);

    // Simulate step-by-step upload process
    for (let i = 0; i < steps.length; i++) {
      setCurrentStep(i);
      setProgress(steps[i].progress);
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post("http://localhost:8001/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      console.log("Uploaded:", res.data);
      setProgress(100);
      setFile(null);
      setUploading(false);
      setDistributionSteps([]);
      setCurrentStep(0);
      onUploadSuccess();
    } catch (err) {
      console.error(err);
      setUploading(false);
      alert("Upload failed! Make sure the chunk servers are running on ports 8001, 8002, 8003.");
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="upload-section-container">
      <div className="upload-box">
        <div className="upload-area">
          <div className="upload-icon">📁</div>
          <h3>Upload File to Distributed Storage</h3>
          <p>Files will be automatically chunked and distributed across multiple nodes</p>
          
          <input 
            type="file" 
            id="file-input"
            onChange={handleFileChange}
            disabled={uploading}
            className="file-input"
          />
          <label htmlFor="file-input" className="file-label">
            {file ? file.name : "Choose File"}
          </label>
          
          {file && (
            <div className="file-preview">
              <div className="file-info-row">
                <span><strong>Size:</strong> {formatFileSize(file.size)}</span>
                <span><strong>Type:</strong> {file.type || 'Unknown'}</span>
              </div>
              <div className="estimated-chunks">
                <span>📦 Estimated chunks: {Math.ceil(file.size / (1024 * 1024))}</span>
              </div>
            </div>
          )}
          
          <button 
            onClick={handleUpload}
            disabled={!file || uploading}
            className="upload-btn"
          >
            {uploading ? "Distributing..." : "Upload & Distribute"}
          </button>
        </div>

        {uploading && (
          <div className="distribution-progress">
            <div className="progress-header">
              <h4>🚀 Distributing File</h4>
              <span className="progress-percentage">{progress}%</span>
            </div>
            
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            
            <div className="distribution-steps">
              {distributionSteps.map((step, index) => (
                <div 
                  key={step.step}
                  className={`step ${index <= currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
                >
                  <div className="step-indicator">
                    {index < currentStep ? '✅' : index === currentStep ? '⏳' : '⚪'}
                  </div>
                  <span className="step-message">{step.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}