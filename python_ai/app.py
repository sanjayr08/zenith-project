import json
import logging
import time
import uuid
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from agent import process_query

# Setup Structured Logging
class JSONFormatter(logging.Formatter):
    def format(self, record):
        log_obj = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "message": record.getMessage(),
            "module": record.module,
        }
        if hasattr(record, "request_id"):
            log_obj["request_id"] = record.request_id
        return json.dumps(log_obj)

logger = logging.getLogger("pharmacy_ai")
handler = logging.StreamHandler()
handler.setFormatter(JSONFormatter())
logger.addHandler(handler)
logger.setLevel(logging.INFO)
# Prevent double logging if root logger is active
logger.propagate = False

app = FastAPI(title="Pharmacy AI Agent", version="1.0.0")

@app.middleware("http")
async def add_process_time_and_id(request: Request, call_next):
    request_id = str(uuid.uuid4())
    request.state.request_id = request_id
    
    # Contextual logging hack for this simple setup
    # In production, use contextvars
    
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    logger.info(json.dumps({
        "event": "request_processed",
        "method": request.method,
        "path": request.url.path,
        "status_code": response.status_code,
        "duration": round(process_time, 4),
        "request_id": request_id
    }))
    return response

class QueryRequest(BaseModel):
    query: str
    session_id: str = "default_session"

class QueryResponse(BaseModel):
    answer: str
    data: Optional[List[Dict[str, Any]]] = None
    recommendations: Optional[List[str]] = None

@app.post("/ai-chat", response_model=QueryResponse)
async def chat_endpoint(request: QueryRequest):
    # Log the incoming query
    logger.info(json.dumps({
        "event": "query_received",
        "query": request.query, 
        "session_id": request.session_id
    }))
    
    try:
        raw_response = process_query(request.query, request.session_id)
        
        # specific logic to parse the JSON from the LLM response if it's wrapped in markdown code blocks
        clean_response = raw_response.strip()
        if clean_response.startswith("```json"):
            clean_response = clean_response[7:]
        if clean_response.endswith("```"):
            clean_response = clean_response[:-3]
        
        try:
            parsed_json = json.loads(clean_response)
            return QueryResponse(
                answer=parsed_json.get("answer", raw_response),
                data=parsed_json.get("data", []),
                recommendations=parsed_json.get("recommendations", [])
            )
        except json.JSONDecodeError:
            # Fallback if LLM didn't return valid JSON
            logger.warning("LLM did not return valid JSON. Returning raw text.")
            return QueryResponse(
                answer=raw_response,
                data=[],
                recommendations=[]
            )
            
    except Exception as e:
        logger.error(json.dumps({
            "event": "query_failed",
            "error": str(e),
            "session_id": request.session_id
        }))
        raise HTTPException(status_code=500, detail="Internal AI Service Error")

@app.get("/health")
def health_check():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
