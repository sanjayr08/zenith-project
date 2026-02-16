# Pharmacy AI Service Documentation

## Overview
This service provides an intelligent AI agent for your pharmacy analytics platform. It uses **LangChain**, **Anthropic Claude**, and **PostgreSQL** to answer questions, analyze data, and provide proactive alerts.

## Features
-   **Natural Language Chat**: Ask about inventory, sales, and profits.
-   **FEFO Logic**: Strictly follows First-Expire-First-Out principles.
-   **Conversation Memory**: Remembers context across messages (stored in DB).
-   **RAG (Document Search)**: Answers questions from PDF/Text manuals in `documents/`.
-   **Proactive Alerts**: Background job checks for expiring drugs daily.
-   **Structured Logging**: JSON logs for easy monitoring.

## Setup

1.  **Prerequisites**:
    -   Python 3.9+
    -   PostgreSQL Database
    -   API Key (Anthropic) in `.env` as `ANTIGRAVITY_API_KEY` or `ANTHROPIC_API_KEY`

2.  **Installation**:
    ```bash
    cd "e:\zenith hack\python_ai"
    pip install -r requirements.txt
    ```

## Usage

### 1. Start the API Server
The main entry point for the Chat API.
```bash
uvicorn app:app --reload --port 8000
```
-   **Endpoint**: `POST http://localhost:8000/ai-chat`
-   **Payload**: `{"query": "your question", "session_id": "user_123"}`

### 2. Start the Scheduler (Alerts)
Runs background jobs to check for expiry and log alerts.
```bash
python scheduler.py
```

### 3. Ingest Documents (RAG)
To add new manuals or policies:
1.  Place `.pdf` or `.txt` files in `python_ai/documents/`.
2.  Run the ingestion script:
    ```bash
    python ingest_docs.py
    ```

### 4. Run Tests
Verify the system is working correctly.
```bash
# Basic API Logic check
python test_api.py

# Permanent Memory check
python test_memory.py

# Automated Accuracy Evaluation
python test_evaluation.py
```

## Troubleshooting
-   **Database Error**: Ensure `DATABASE_URL` in `.env` is correct and PostgreSQL is running.
-   **API Error**: Check the terminal output for structured JSON logs.
-   **Memory Not Working**: Ensure `langchain-postgres` installed and table permissions are correct.
