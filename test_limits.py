import requests
import json
import time

def test_pollinations(length):
    print(f"Testing Pollinations with {length} chars...")
    prompt = "a" * length
    url = f"https://text.pollinations.ai/{prompt}"
    try:
        start = time.time()
        response = requests.get(url, timeout=30)
        duration = time.time() - start
        if response.status_code == 200:
            print(f"Pollinations {length}: OK ({duration:.2f}s)")
            return True
        else:
            print(f"Pollinations {length}: FAILED ({response.status_code})")
            return False
    except Exception as e:
        print(f"Pollinations {length}: ERROR ({str(e)})")
        return False

def test_wormgpt(length):
    print(f"Testing WormGPT with {length} chars...")
    prompt = "a" * length
    url = "https://vetrex.x10.mx/api/wormgpt_ai.php"
    payload = {
        "text": "test",
        "prompt": prompt
    }
    try:
        start = time.time()
        response = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=30)
        duration = time.time() - start
        if response.status_code == 200:
            print(f"WormGPT {length}: OK ({duration:.2f}s)")
            return True
        else:
            print(f"WormGPT {length}: FAILED ({response.status_code})")
            return False
    except Exception as e:
        print(f"WormGPT {length}: ERROR ({str(e)})")
        return False

lengths = [1000, 2000, 4000, 8000, 16000, 32000]

print("--- STARTING TESTS ---")

# Pollinations (GET request limit likely hits first)
print("\n--- Testing Pollinations (GET) ---")
pollinations_limit = 0
for l in lengths:
    if test_pollinations(l):
        pollinations_limit = l
    else:
        break

# WormGPT (POST request)
print("\n--- Testing WormGPT (POST) ---")
wormgpt_limit = 0
for l in lengths:
    if test_wormgpt(l):
        wormgpt_limit = l
    else:
        break

print(f"\n--- RESULTS ---")
print(f"Pollinations Max Safe Chars: ~{pollinations_limit}")
print(f"WormGPT Max Safe Chars: ~{wormgpt_limit}")
