@echo off
echo Starting Chunk Server Node 1 on port 8001...
set NODE_ID=node-1
set NODE_PORT=8001
set NODE_URL=http://localhost:8001
cd /d "C:\Users\Daksh\Desktop\dc\ise\dfs-project\chunk_server"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001