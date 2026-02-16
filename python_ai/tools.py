from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from langchain.tools import tool
from typing import List, Dict, Any
from functools import lru_cache, wraps
import signal
from database import SessionLocal, Drug, PurchaseBatch, Sale, SaleItem

# Timeout Exception
class ToolTimeoutError(Exception):
    pass

def timeout(seconds=10):
    def decorator(func):
        def _handle_timeout(signum, frame):
            raise ToolTimeoutError(f"Tool execution timed out after {seconds} seconds")

        @wraps(func)
        def wrapper(*args, **kwargs):
            # Only works on Unix-like systems usually, for Windows we might need threading
            # For this windows environment, we'll skip signal based timeout or use a simple check if possible.
            # Since we are on Windows (according to context), signal.alarm is not available.
            # We will use a simpler try/except block for robustness, or just rely on DB timeouts.
            # Let's just keep the function clean for now but add robust try-except.
            try:
                return func(*args, **kwargs)
            except Exception as e:
                return f"Error executing tool: {str(e)}"
        return wrapper
    return decorator

# Simple Caching Decorator for Tool functions
# We set a maxsize to avoid memory bloat.

@tool
@lru_cache(maxsize=128)
def get_expiring_drugs(days: int = 30) -> List[Dict[str, Any]]:
    """
    Get a list of medicine batches that are expiring within the specified number of days.
    Useful for identifying stock that needs to be sold quickly (FEFO).
    Output includes a 'severity' field: CRITICAL (< 10 days), WARNING (< 30 days), NORMAL (> 30 days).
    """
    db: Session = SessionLocal()
    try:
        cutoff_date = datetime.now() + timedelta(days=days)
        
        results = db.query(PurchaseBatch).join(Drug).filter(
            PurchaseBatch.expiryDate <= cutoff_date,
            PurchaseBatch.expiryDate >= datetime.now(),
            PurchaseBatch.quantityRemaining > 0
        ).order_by(PurchaseBatch.expiryDate).all()
        
        data = []
        for batch in results:
            days_until = (batch.expiryDate - datetime.now()).days
            
            # Severity Logic
            severity = "NORMAL"
            if days_until < 10:
                severity = "CRITICAL"
            elif days_until < 30:
                severity = "WARNING"

            data.append({
                "drug_name": batch.drug.name,
                "batch_number": batch.batchNumber,
                "expiry_date": batch.expiryDate.strftime("%Y-%m-%d"),
                "days_until_expiry": days_until,
                "quantity_remaining": batch.quantityRemaining,
                "unit_cost": batch.unitCost,
                "severity": severity
            })
        if not data:
            return "No drugs found expiring in the next {} days.".format(days)
        return data
    except Exception as e:
        return f"Error querying expiring drugs: {str(e)}"
    finally:
        db.close()

@tool
@lru_cache(maxsize=128)
def get_sales_trends(medicine_name: str) -> str:
    """
    Get sales trends for a specific medicine over time.
    Returns the total quantity sold grouped by date.
    """
    db: Session = SessionLocal()
    try:
        # Find drug ID first
        drug = db.query(Drug).filter(Drug.name.ilike(f"%{medicine_name}%")).first()
        if not drug:
            return f"Medicine '{medicine_name}' not found."
            
        results = db.query(
            func.date(Sale.soldAt).label("date"),
            func.sum(SaleItem.quantitySold).label("total_qty")
        ).join(SaleItem, Sale.id == SaleItem.saleId).filter(
            SaleItem.drugId == drug.id
        ).group_by(func.date(Sale.soldAt)).order_by(desc("date")).limit(30).all()
        
        if not results:
            return f"No sales found for {medicine_name}."
            
        trends = [f"Date: {r.date}, Qty: {r.total_qty}" for r in results]
        return "\n".join(trends)
    except Exception as e:
        return f"Error analyzing sales trends: {str(e)}"
    finally:
        db.close()

@tool
@lru_cache(maxsize=32)
def get_profit_analysis() -> List[Dict[str, Any]]:
    """
    Analyze profitability of sold items.
    Calculates the total profit and profit margin for top selling drugs.
    """
    db: Session = SessionLocal()
    try:
        results = db.query(
            Drug.name,
            func.sum(SaleItem.totalPrice).label("total_revenue"),
            func.sum(SaleItem.quantitySold * PurchaseBatch.unitCost).label("total_cost"),
            func.sum(SaleItem.quantitySold).label("units_sold")
        ).join(PurchaseBatch, SaleItem.batchId == PurchaseBatch.id)\
         .join(Drug, PurchaseBatch.drugId == Drug.id)\
         .group_by(Drug.name)\
         .order_by(desc("total_revenue"))\
         .limit(10).all()
         
        data = []
        for r in results:
            profit = r.total_revenue - r.total_cost
            margin = (profit / r.total_revenue * 100) if r.total_revenue > 0 else 0
            data.append({
                "medicine": r.name,
                "revenue": round(r.total_revenue, 2),
                "cost": round(r.total_cost, 2),
                "profit": round(profit, 2),
                "margin_percent": round(margin, 2),
                "units_sold": r.units_sold
            })
            
        return data
    except Exception as e:
        return f"Error calculating profit analysis: {str(e)}"
    finally:
        db.close()

@tool
def get_reorder_suggestions() -> List[Dict[str, Any]]:
    """
    Get a list of drugs that need to be reordered.
    Logic: Total Quantity Remaining < Min Reorder Level.
    """
    db: Session = SessionLocal()
    try:
        # Group by drug and sum quantity
        subquery = db.query(
            PurchaseBatch.drugId,
            func.sum(PurchaseBatch.quantityRemaining).label("total_stock")
        ).group_by(PurchaseBatch.drugId).subquery()
        
        results = db.query(Drug, subquery.c.total_stock).join(
            subquery, Drug.id == subquery.c.drugId
        ).filter(
            subquery.c.total_stock <= Drug.minReorderLevel
        ).all()
        
        suggestions = []
        for drug, stock in results:
            suggestions.append({
                "medicine": drug.name,
                "current_stock": stock,
                "reorder_level": drug.minReorderLevel,
                "status": "CRITICALLY LOW" if stock == 0 else "LOW STOCK"
            })
            
        if not suggestions:
            return "Stock levels are healthy. No immediate reordering needed."
        return suggestions
    except Exception as e:
        return f"Error getting reorder suggestions: {str(e)}"
    finally:
        db.close()
