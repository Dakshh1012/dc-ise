from fastapi import FastAPI, HTTPException, Request
from .database import engine, Base, get_db
from . import models
from sqlalchemy.orm import Session
import math

app = FastAPI(title='DFS Metadata Service')

# create tables
Base.metadata.create_all(bind=engine)

CHUNK_SIZE = 64 * 1024 * 1024 # 64MB default
REPLICATION_FACTOR = 2

@app.post('/nodes/register')
async def register_node(payload: dict, request: Request):
    db = next(get_db())
    url = payload.get('url')
    if not url:
        raise HTTPException(status_code=400, detail='url required')
    node = db.query(models.StorageNode).filter_by(url=url).first()
    if not node:
        node = models.StorageNode(url=url, total_capacity=payload.get('total_capacity', 0), used=payload.get('used',0))
        db.add(node)
    else:
        node.used = payload.get('used', node.used)
        node.total_capacity = payload.get('total_capacity', node.total_capacity)
        node.last_heartbeat = models.now()
    db.commit()
    return {'status':'ok'}

@app.post('/files')
async def create_file(payload: dict):
    # payload: {path, size}
    path = payload.get('path')
    size = int(payload.get('size',0))
    if not path or size <= 0:
        raise HTTPException(status_code=400, detail='path and positive size required')
    db = next(get_db())
    existing = db.query(models.File).filter_by(path=path).first()
    if existing:
        raise HTTPException(status_code=400, detail='file exists')
    f = models.File(path=path, size=size, chunk_size=CHUNK_SIZE)    
    db.add(f)
    db.commit()
    db.refresh(f)

    # allocate chunk plan
    chunk_count = math.ceil(size / CHUNK_SIZE)
    nodes = db.query(models.StorageNode).filter_by(status='UP').all()
    if len(nodes) == 0:
        raise HTTPException(status_code=503, detail='no storage nodes available')
    # rotate nodes for distribution
    plan = []
    for idx in range(chunk_count):
        chosen = []
        # simple round-robin: pick replication_factor nodes
        for r in range(REPLICATION_FACTOR):
            chosen.append(nodes[(idx + r) % len(nodes)].url)
        plan.append({'index': idx, 'nodes': chosen})
    return {'file_id': f.id, 'chunk_size': CHUNK_SIZE, 'plan': plan}

@app.post('/files/{file_id}/chunks/{index}/commit')
async def commit_chunk(file_id: str, index: int, payload: dict):
    # payload: {checksum, size, node_url}
    checksum = payload.get('checksum')
    size = int(payload.get('size',0))
    node_url = payload.get('node_url')
    db = next(get_db())
    f = db.query(models.File).filter_by(id=file_id).first()
    if not f:
        raise HTTPException(status_code=404, detail='file not found')
    # create chunk entry
    chunk = models.Chunk(file_id=file_id, index=index, size=size, checksum=checksum)
    db.add(chunk)
    db.commit()
    db.refresh(chunk)
    # create replica record
    replica = models.ChunkReplica(chunk_id=chunk.id, node_url=node_url)
    db.add(replica)
    db.commit()
    return {'status':'ok'}

@app.post('/files/{file_id}/finalize')
async def finalize_file(file_id: str):
    db = next(get_db())
    f = db.query(models.File).filter_by(id=file_id).first()
    if not f:
        raise HTTPException(status_code=404, detail='file not found')
    # simple check: count chunks expected
    expected = math.ceil(f.size / f.chunk_size)
    actual = db.query(models.Chunk).filter_by(file_id=file_id).count()
    if actual < expected:
        raise HTTPException(status_code=400, detail=f'missing chunks: expected {expected}, got {actual}')
    f.status = 'READY'
    db.commit()
    return {'status':'ok'}

@app.get('/files/{file_id}')
async def get_file(file_id: str):
    db = next(get_db())
    f = db.query(models.File).filter_by(id=file_id).first()
    if not f:
        raise HTTPException(status_code=404, detail='file not found')
    chunks = db.query(models.Chunk).filter_by(file_id=file_id).order_by(models.Chunk.index).all()
    result = []
    for c in chunks:
        reps = [r.node_url for r in c.replicas]
        result.append({'index': c.index, 'size': c.size, 'checksum': c.checksum, 'replicas': reps})
    return {'file': {'id': f.id, 'path': f.path, 'size': f.size, 'status': f.status}, 'chunks': result}