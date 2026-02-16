import os
from sqlalchemy import create_engine, Column, String, Integer, Float, DateTime, ForeignKey, text
from sqlalchemy.orm import sessionmaker, declarative_base, relationship
from dotenv import load_dotenv
from pathlib import Path

# Load env from parent directory
env_path = Path(__file__).resolve().parent.parent / '.env'
load_dotenv(dotenv_path=env_path)

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL not found in .env file")

# Ensure the URL is in the correct format for SQLAlchemy (postgresql:// instead of postgres://)
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Minimal Models matching Prisma Schema for tools to use
class Drug(Base):
    __tablename__ = 'drugs'
    id = Column(String, primary_key=True)
    name = Column(String)
    minReorderLevel = Column(Integer)
    batches = relationship("PurchaseBatch", back_populates="drug")

class PurchaseBatch(Base):
    __tablename__ = 'purchase_batches'
    id = Column(String, primary_key=True)
    batchNumber = Column(String)
    drugId = Column(String, ForeignKey('drugs.id'))
    expiryDate = Column(DateTime)
    unitCost = Column(Float)
    quantityRemaining = Column(Integer)
    drug = relationship("Drug", back_populates="batches")

class Sale(Base):
    __tablename__ = 'sales'
    id = Column(String, primary_key=True)
    soldAt = Column(DateTime)
    items = relationship("SaleItem", back_populates="sale")

class SaleItem(Base):
    __tablename__ = 'sale_items'
    id = Column(String, primary_key=True)
    saleId = Column(String, ForeignKey('sales.id'))
    drugId = Column(String)
    batchId = Column(String, ForeignKey('purchase_batches.id')) # Ideally link to batch
    quantitySold = Column(Integer)
    sellingPrice = Column(Float)
    totalPrice = Column(Float)
    sale = relationship("Sale", back_populates="items")
    # batch = relationship("PurchaseBatch") # Optional if needed

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
