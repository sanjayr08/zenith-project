import requests
import json
import time

URL = "http://localhost:8000/ai-chat"

# "Golden Dataset" - Questions we expect specific types of answers for
TEST_CASES = [
    {
        "query": "Which medicines are expiring in the next 30 days?",
        "expected_keywords": ["expiry", "days", "batch"],
        "min_data_count": 0 # We accept 0 if empty, but structure must match
    },
    {
        "query": "Tell me the sales trend for 'UnknownDrug123'",
        "expected_keywords": ["not found", "no sales"],
        "expect_empty_data": True
    },
    {
        "query": "What is the profit margin for my top drugs?",
        "expected_keywords": ["profit", "margin", "revenue"],
        "min_data_count": 1 # Assuming we have some sales
    }
]

def run_evaluation():
    print(f"Running Evaluation on {len(TEST_CASES)} test cases...\n")
    passed = 0
    failed = 0
    
    for i, test in enumerate(TEST_CASES):
        print(f"Case {i+1}: {test['query']}")
        try:
            start = time.time()
            response = requests.post(URL, json={"query": test['query']})
            duration = time.time() - start
            
            if response.status_code != 200:
                print(f"  FAILED: Status {response.status_code}")
                failed += 1
                continue
                
            result = response.json()
            answer = result.get("answer", "").lower()
            data = result.get("data", [])
            
            # Checks
            keywords_met = any(k in answer for k in test["expected_keywords"])
            
            data_check = True
            if test.get("min_data_count", 0) > 0:
                if len(data) < test["min_data_count"]:
                    data_check = False
            
            if test.get("expect_empty_data") and len(data) > 0:
                data_check = False # Warn but maybe not fail if fuzzy matching found something
                
            if keywords_met and data_check:
                print(f"  PASSED ({duration:.2f}s)")
                passed += 1
            else:
                print(f"  FAILED: Keywords Met? {keywords_met}, Data Check? {data_check}")
                print(f"  Answer: {result.get('answer')[:100]}...")
                failed += 1
                
        except Exception as e:
            print(f"  ERROR: {e}")
            failed += 1
            
    print(f"\n--- Result: {passed} PASSED, {failed} FAILED ---")

if __name__ == "__main__":
    run_evaluation()
