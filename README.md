# EdgeIQ DNS Lookup

**Free DNS lookup tool** — query A, AAAA, MX, NS, TXT, CNAME records for any domain using Cloudflare DNS-over-HTTPS (1.1.1.1). Fast, reliable, no install required.

![DNS Lookup](https://edgeiqlabs.com/tools/dns-lookup)

## What it does

Queries Cloudflare's global DNS resolver and returns all published DNS records for a domain in seconds. No rate limits, no API keys needed.

## Features

- **6 record types** — A, AAAA, MX, NS, TXT, CNAME
- **Cloudflare DNS-over-HTTPS** — uses 1.1.1.1 resolver, fast globally
- **No API key required** — fully free to use
- **JSON output** — easy to pipe into other tools

## Installation

### Quick (Python + curl)

```bash
# No install needed — just run:
curl -s -X POST https://edgeiq-dns-lookup.gpalmieri21.workers.dev \
  -H "Content-Type: application/json" \
  -d '{"domain": "google.com"}'
```

### As a Python module

```bash
git clone https://github.com/snipercat69/edgeiq-dns-lookup.git
cd edgeiq-dns-lookup
pip install requests
python3 -c "
import requests, json
r = requests.post('https://edgeiq-dns-lookup.gpalmieri21.workers.dev',
    json={'domain': 'google.com'})
print(json.dumps(r.json(), indent=2))
"
```

## Usage

### CLI

```bash
# Basic lookup
curl -s -X POST https://edgeiq-dns-lookup.gpalmieri21.workers.dev \
  -H "Content-Type: application/json" \
  -d '{"domain": "example.com"}'

# Specific record types only
curl -s -X POST https://edgeiq-dns-lookup.gpalmieri21.workers.dev \
  -H "Content-Type: application/json" \
  -d '{"domain": "github.com", "types": ["A", "MX"]}'
```

### Python

```python
import requests

resp = requests.post(
    'https://edgeiq-dns-lookup.gpalmieri21.workers.dev',
    json={'domain': 'stripe.com', 'types': ['A', 'AAAA', 'MX']}
)
data = resp.json()
print(f"Domain: {data['domain']}")
print(f"Total records: {data['totalRecords']}")
for r in data['results']:
    print(f"\n[{r['type']}]")
    for rec in r['records']:
        print(f"  {rec}")
```

## Response format

```json
{
  "domain": "google.com",
  "totalRecords": 19,
  "results": [
    { "type": "A",    "records": ["142.251.211.110"] },
    { "type": "MX",   "records": ["10 smtp.google.com."] },
    { "type": "NS",   "records": ["ns1.google.com.", "ns2.google.com.", ...] },
    { "type": "TXT",  "records": ["\"v=spf1 ...\"", "\"google-site-verification=...\"", ...] },
    { "type": "CNAME", "records": [] }
  ]
}
```

## API Endpoint

| Method | URL |
|--------|-----|
| POST | `https://edgeiq-dns-lookup.gpalmieri21.workers.dev` |

**Request body:**
```json
{
  "domain": "example.com",
  "types": ["A", "AAAA", "MX", "NS", "TXT", "CNAME"]
}
```

All fields optional — defaults to querying A, MX, NS, TXT, CNAME if `types` omitted.

## Deploy your own

```bash
npm install -g wrangler
wrangler login
git clone https://github.com/snipercat69/edgeiq-dns-lookup.git
cd edgeiq-dns-lookup
wrangler deploy
```

## License

MIT — free to use, modify, and distribute.

---

Part of [EdgeIQ Labs](https://edgeiqlabs.com) — security intelligence tools for developers and security teams.