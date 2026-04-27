/**
 * EdgeIQ DNS Lookup — Cloudflare Worker
 * Performs DNS record lookups: A, AAAA, MX, NS, TXT, CNAME
 * Uses Cloudflare DNS over HTTPS (1.1.1.1) — fast and reliable from CF edge.
 */

interface Env {
  ALLOWED_ORIGIN?: string;
}

type RecordType = 'A' | 'AAAA' | 'MX' | 'NS' | 'TXT' | 'CNAME' | 'SOA';

interface DnsResult {
  type: string;
  records: string[];
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed. Use POST.' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    let body: { domain?: string; types?: string[] };
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    const domain = (body.domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    const types: RecordType[] = (body.types || ['A', 'MX', 'NS', 'TXT', 'CNAME']).filter(
      (t: string) => ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA'].includes(t)
    ) as RecordType[];

    if (!domain) {
      return new Response(JSON.stringify({ error: 'domain is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;
    if (!domainRegex.test(domain)) {
      return new Response(JSON.stringify({ error: 'Invalid domain format.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    try {
      const results = await Promise.all(types.map(t => lookupRecord(domain, t)));
      const out: DnsResult[] = results.filter(r => r.records.length > 0);

      return new Response(JSON.stringify({
        domain,
        totalRecords: out.reduce((sum, r) => sum + r.records.length, 0),
        results: out,
      }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'DNS lookup failed';
      return new Response(JSON.stringify({ error: `Lookup failed: ${message}` }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }
  },
};

async function lookupRecord(domain: string, type: RecordType): Promise<DnsResult> {
  // Cloudflare DNS-over-HTTPS endpoint
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`;

  try {
    const resp = await fetch(url, {
      headers: {
        'Accept': 'application/dns-json',
        'User-Agent': 'EdgeIQ-DNSLookup/1.0',
      },
      cf: { cacheTtl: 600, cacheKey: `dns-${domain}-${type}` },
    } as RequestInit);

    if (!resp.ok) {
      return { type, records: [] };
    }

    const data = await resp.json() as any;
    const records: string[] = [];

    if (data.Answer) {
      for (const ans of data.Answer) {
        if (ans.data) {
          // Format MX records nicely: priority followed by mail server
          if (type === 'MX') {
            records.push(`${ans.data}`);
          } else {
            records.push(ans.data);
          }
        }
      }
    }

    return { type, records };
  } catch {
    return { type, records: [] };
  }
}