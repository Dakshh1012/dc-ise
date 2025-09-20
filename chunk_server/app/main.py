# chunk_server/app/main.py

import os
import time
import requests
import uuid
import json
from threading import Thread
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# ----------------------------------------------------
# Config
# ----------------------------------------------------
# Get node configuration from environment or default values
NODE_ID = os.getenv("NODE_ID", "node-1")
NODE_PORT = os.getenv("NODE_PORT", "8001")
CHUNK_DIR = f"data/chunks_{NODE_ID}"  # Separate storage for each node
METADATA_FILE = os.path.join(CHUNK_DIR, "metadata.json")
METADATA_URL = os.getenv("METADATA_URL", "http://localhost:8000")
NODE_URL = os.getenv("NODE_URL", f"http://localhost:{NODE_PORT}")

# Make sure chunk storage exists
os.makedirs(CHUNK_DIR, exist_ok=True)

# ----------------------------------------------------
# Background: Heartbeat registration with metadata
# ----------------------------------------------------
def register_loop():
    while True:
        try:
            requests.post(f"{METADATA_URL}/nodes/register", json={"url": NODE_URL})
            print(f"[Heartbeat] Registered {NODE_URL} with metadata service")
        except Exception as e:
            print(f"[Heartbeat Error] {e}")
        time.sleep(10)  # send heartbeat every 10s

# ----------------------------------------------------
# Lifespan handler (startup/shutdown)
# ----------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    t = Thread(target=register_loop, daemon=True)
    t.start()
    print("[Startup] Chunk server is starting...")
    yield
    print("[Shutdown] Chunk server is shutting down...")

# ----------------------------------------------------
# FastAPI app with lifespan and CORS
# ----------------------------------------------------
app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------------------------------
# Helper: Save metadata
# ----------------------------------------------------
def save_metadata(chunk_id, original_name):
    data = {}
    if os.path.exists(METADATA_FILE):
        with open(METADATA_FILE, "r") as f:
            data = json.load(f)
    data[chunk_id] = original_name
    with open(METADATA_FILE, "w") as f:
        json.dump(data, f)

def load_metadata():
    if os.path.exists(METADATA_FILE):
        with open(METADATA_FILE, "r") as f:
            return json.load(f)
    return {}

# ----------------------------------------------------
# API Endpoints
# ----------------------------------------------------
@app.post("/upload")
async def upload_chunk(file: UploadFile = File(...)):
    """Upload a file chunk and save with original filename."""
    chunk_id = str(uuid.uuid4())
    file_path = os.path.join(CHUNK_DIR, f"{chunk_id}.bin")
    try:
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
        save_metadata(chunk_id, file.filename)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")
    return {"status": "ok", "chunk_id": chunk_id, "name": file.filename}

@app.get("/files")
async def list_files():
    """List all uploaded chunks with original filename."""
    files = []
    metadata = load_metadata()
    for f in os.listdir(CHUNK_DIR):
        if f.endswith(".bin") and f != "metadata.json":
            chunk_id = f.replace(".bin", "")
            files.append({
                "id": chunk_id,
                "name": metadata.get(chunk_id, f"{chunk_id}.bin"),
                "size": os.path.getsize(os.path.join(CHUNK_DIR, f))
            })
    return files

@app.get("/download/{chunk_id}")
async def download_chunk(chunk_id: str):
    """Download a file chunk with original filename."""
    file_path = os.path.join(CHUNK_DIR, f"{chunk_id}.bin")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Chunk not found")

    metadata = load_metadata()
    filename = metadata.get(chunk_id, f"{chunk_id}.bin")
    return FileResponse(file_path, media_type="application/octet-stream", filename=filename)

@app.get("/health")
async def health_check():
    """Heartbeat check endpoint."""
    # Count chunks in this node's storage
    chunk_count = 0
    if os.path.exists(CHUNK_DIR):
        chunk_count = len([f for f in os.listdir(CHUNK_DIR) if f.endswith('.bin')])
    
    return {
        "status": "healthy", 
        "node_id": NODE_ID,
        "node_url": NODE_URL,
        "port": NODE_PORT,
        "chunks_stored": chunk_count,
        "storage_path": CHUNK_DIR
    }
