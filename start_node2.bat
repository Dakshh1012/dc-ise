@echo off
echo Starting Chunk Server Node 2 on port 8002...
set NODE_ID=node-2
set NODE_PORT=8002
set NODE_URL=http://localhost:8002
cd /d "C:\Users\Daksh\Desktop\dc\ise\dfs-project\chunk_server"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8002