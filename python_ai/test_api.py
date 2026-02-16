import requests
import json
import time

URL = "http://localhost:8000/ai-chat"

def test_query(query_text, session_id="test_session"):
    print(f"\n--- Testing Query: '{query_text}' (Session: {session_id}) ---")
    start = time.time()
    try:
        response = requests.post(URL, json={"query": query_text, "session_id": session_id})
        duration = time.time() - start
        if response.status_code == 200:
            print(f"Status: Success ({duration:.2f}s)")
            data = response.json()
            print(json.dumps(data, indent=2))
        else:
            print(f"Status: Failed ({response.status_code})")
            print(response.text)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    # 1. Test Memory (Context retention)
    print("\nXXX TESTING MEMORY XXX")
    test_query("What is the min reorder level for Paracetamol?", "session_A")
    test_query("What about Amoxicillin?", "session_A") # Should understand "What about..." refers to reorder level
    
    # 2. Test RAG
    print("\nXXX TESTING RAG (DOCUMENTS) XXX")
    test_query("What is the general policy on FEFO?", "session_B")
    
    # 3. Test Caching (Second call should be faster)
    print("\nXXX TESTING CACHING XXX")
    test_query("Which medicines are expiring in 60 days?", "session_C")
    test_query("Which medicines are expiring in 60 days?", "session_C")
