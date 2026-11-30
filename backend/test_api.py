import httpx

base_url = "http://127.0.0.1:8000"

def run_tests():
    print("Testing /api/navigation/locations")
    r = httpx.get(f"{base_url}/api/navigation/locations")
    print(r.status_code)
    print(r.json()[:2])
    
    print("\nTesting /api/navigation/edges")
    r = httpx.get(f"{base_url}/api/navigation/edges")
    print(r.status_code)
    print(r.json()[:2])
    
    print("\nTesting /api/navigation/graph")
    r = httpx.get(f"{base_url}/api/navigation/graph")
    print(r.status_code)
    data = r.json()
    print("Nodes count:", len(data["nodes"]))
    print("Adj list keys count:", len(data["adjacency_list"]))
    
    print("\nTesting invalid request (POST to GET endpoint)")
    r = httpx.post(f"{base_url}/api/navigation/graph")
    print(r.status_code)

if __name__ == "__main__":
    run_tests()
