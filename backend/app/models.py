from sqlalchemy import Column, Integer, String, BigInteger, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base
import datetime
import uuid


def now():
    return datetime.datetime.utcnow()
class File(Base):
    __tablename__ = 'files'
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    path = Column(String, unique=True, index=True)
    size = Column(BigInteger)
    chunk_size = Column(Integer, default=64*1024*1024)
    status = Column(String, default='CREATING')
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now)
    chunks = relationship('Chunk', back_populates='file')
class Chunk(Base):
    __tablename__ = 'chunks'
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    file_id = Column(String, ForeignKey('files.id'))
    index = Column(Integer)
    size = Column(BigInteger)
    checksum = Column(String)
    file = relationship('File', back_populates='chunks')
    replicas = relationship('ChunkReplica', back_populates='chunk')
class ChunkReplica(Base):
    __tablename__ = 'chunk_replicas'
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    chunk_id = Column(String, ForeignKey('chunks.id'))
    node_url = Column(String)
    status = Column(String, default='ACTIVE')
    chunk = relationship('Chunk', back_populates='replicas')
class StorageNode(Base):
    __tablename__ = 'storage_nodes'
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    url = Column(String, unique=True)
    total_capacity = Column(BigInteger, default=0)
    used = Column(BigInteger, default=0)
    status = Column(String, default='UP')
    last_heartbeat = Column(DateTime, default=now)