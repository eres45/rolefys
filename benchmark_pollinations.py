import requests
import json
import time

def get_models():
    try:
        response = requests.get("https://text.pollinations.ai/models")
        if response.status_code == 200:
            return response.json()
        print(f"Failed to fetch models: {response.status_code}")
        return []
    except Exception as e:
        print(f"Error fetching models: {e}")
        return []

def test_model(model_name, length):
    print(f"Testing {model_name} with {length} chars...", end="", flush=True)
    prompt = "a" * length
    url = "https://text.pollinations.ai/"
    payload = {
        "messages": [
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": f"Repeat this: {prompt[:10]}... (length check)"}
        ],
        "model": model_name,
        "jsonMode": False
    }
    
    try:
        start = time.time()
        response = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=60)
        duration = time.time() - start
        
        if response.status_code == 200:
            print(f" OK ({duration:.2f}s)")
            return True
        else:
            print(f" FAILED ({response.status_code})")
            return False
    except Exception as e:
        print(f" ERROR ({str(e)})")
        return False

def benchmark():
    models = get_models()
    if not models:
        print("No models found.")
        return

    print(f"Found {len(models)} models: {[m['name'] for m in models]}")
    
    # Test lengths (in characters)
    lengths = [4000, 8000, 16000, 32000, 64000, 100000]
    
    best_model = None
    max_len = 0
    
    results = {}

    for model_info in models:
        model_name = model_info['name']
        print(f"\n--- Benchmarking {model_name} ---")
        
        model_max = 0
        for l in lengths:
            # Skip if we already failed a smaller length (optimization)
            if model_max > 0 and l > lengths[lengths.index(model_max)+1]:
                 break
                 
            if test_model(model_name, l):
                model_max = l
            else:
                break
        
        results[model_name] = model_max
        if model_max > max_len:
            max_len = model_max
            best_model = model_name

    print("\n" + "="*40)
    print("FINAL RESULTS (Max Safe Characters)")
    print("="*40)
    
    # Sort by max length descending
    sorted_results = sorted(results.items(), key=lambda x: x[1], reverse=True)
    
    for m, l in sorted_results:
        print(f"{m:<15}: {l}")
        
    print("="*40)
    print(f"WINNER: {best_model} with ~{max_len} characters")

if __name__ == "__main__":
    benchmark()
