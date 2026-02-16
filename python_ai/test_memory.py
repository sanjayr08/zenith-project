import requests
import json
import time

URL = "http://localhost:8000/ai-chat"
SESSION_ID = "persistent_user_1"

def test_query(query_text, session_id):
    print(f"\n--- Testing Query: '{query_text}' (Session: {session_id}) ---")
    try:
        response = requests.post(URL, json={"query": query_text, "session_id": session_id})
        if response.status_code == 200:
            print("Status: Success")
            data = response.json()
            print(f"Answer: {data.get('answer')}")
        else:
            print(f"Status: Failed ({response.status_code})")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    print("Step 1: Set context")
    test_query("My name is Sanjay and I am the pharmacy manager.", SESSION_ID)
    
    print("\n[Simulating Server Restart / New Connection]...\n")
    time.sleep(2)
    
    print("Step 2: Check context recall")
    test_query("What is my name and role?", SESSION_ID)
    
    test_query("Which medicines are expiring soon?", SESSION_ID)
