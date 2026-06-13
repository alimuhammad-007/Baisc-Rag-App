'use client';

import { useEffect, useState, useCallback } from 'react';
import { BRANDING } from '@/lib/branding';

interface ApiKey {
  id: string;
  name: string;
  created_at: string;
  last_used_at: string | null;
  is_active: boolean;
}

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never';
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const S: Record<string, React.CSSProperties> = {
  root:    { minHeight: '100vh', backgroundColor: '#1a1a1a', color: '#f5f5f5', fontFamily: "'Inter',system-ui,sans-serif" },
  header:  { height: 56, display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', backgroundColor: '#111111', borderBottom: '1px solid #333333', position: 'sticky', top: 0, zIndex: 10 },
  content: { maxWidth: 900, margin: '0 auto', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 28 },
  card:    { backgroundColor: '#2a2a2a', border: '1px solid #333333', borderRadius: 12, padding: 24 },
  cardH:   { fontSize: 14, fontWeight: 600, color: '#f5f5f5', marginBottom: 4 },
  cardSub: { fontSize: 13, color: '#888888', marginBottom: 20 },
  input:   {
    fontSize: 13, padding: '9px 12px', borderRadius: 8,
    border: '1px solid #333333', backgroundColor: '#1a1a1a',
    color: '#f5f5f5', outline: 'none', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' as const,
  },
  btn:     {
    fontSize: 13, fontWeight: 500, padding: '9px 18px', borderRadius: 8,
    border: 'none', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0,
    backgroundColor: BRANDING.primaryColor, color: '#111111', transition: 'opacity 0.15s',
  },
  btnGhost: {
    fontSize: 12, padding: '5px 10px', borderRadius: 6, border: '1px solid #333333',
    backgroundColor: 'transparent', color: '#888888', cursor: 'pointer', fontFamily: 'inherit',
  },
  btnDanger: {
    fontSize: 12, padding: '5px 10px', borderRadius: 6, border: '1px solid #ef444444',
    backgroundColor: 'transparent', color: '#ef4444', cursor: 'pointer', fontFamily: 'inherit',
  },
  codeBlock: {
    backgroundColor: '#111111', border: '1px solid #333333', borderRadius: 8,
    padding: 16, fontFamily: 'monospace', fontSize: 12, color: '#f5f5f5',
    whiteSpace: 'pre' as const, overflowX: 'auto' as const, lineHeight: 1.7,
  },
  th: { textAlign: 'left' as const, padding: '0 16px 12px', color: '#555555', fontSize: 12, fontWeight: 600, borderBottom: '1px solid #333333', whiteSpace: 'nowrap' as const },
  td: { padding: '12px 16px', fontSize: 13, borderBottom: '1px solid #222222', verticalAlign: 'middle' as const },
};

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(true);
  const [keyName, setKeyName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [origin, setOrigin] = useState('https://yourdomain.com');

  useEffect(() => { setOrigin(window.location.origin); }, []);

  const fetchKeys = useCallback(async () => {
    setLoadingKeys(true);
    try {
      const res = await fetch('/api/keys');
      const data = await res.json();
      setKeys(Array.isArray(data) ? data : []);
    } finally {
      setLoadingKeys(false);
    }
  }, []);

  useEffect(() => { fetchKeys(); }, [fetchKeys]);

  async function generateKey() {
    if (!keyName.trim() || generating) return;
    setGenerating(true);
    setGeneratedKey(null);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: keyName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? 'Failed to generate key'); return; }
      setGeneratedKey(data.key);
      setKeyName('');
      fetchKeys();
    } finally {
      setGenerating(false);
    }
  }

  async function revokeKey(id: string) {
    setRevokingId(id);
    try {
      await fetch(`/api/keys?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      fetchKeys();
    } finally {
      setRevokingId(null);
    }
  }

  function copyKey() {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const curlChat = `curl -X POST ${origin}/api/v1/chat \\
  -H 'Authorization: Bearer YOUR_API_KEY' \\
  -H 'Content-Type: application/json' \\
  -d '{"question": "What is this about?"}'`;

  const curlDocs = `curl ${origin}/api/v1/documents \\
  -H 'Authorization: Bearer YOUR_API_KEY'`;

  const curlFiltered = `curl -X POST ${origin}/api/v1/chat \\
  -H 'Authorization: Bearer YOUR_API_KEY' \\
  -H 'Content-Type: application/json' \\
  -d '{"question": "Summarize this", "document_ids": ["<doc-id>"]}'`;

  return (
    <div style={S.root}>
      <header style={S.header}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#888888', textDecoration: 'none', padding: '4px 8px', borderRadius: 6, border: '1px solid #ffffff20', backgroundColor: '#ffffff08' }}>
          ← Back
        </a>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: `${BRANDING.primaryColor}15`, border: `1px solid ${BRANDING.primaryColor}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{BRANDING.logoEmoji}</div>
          <span style={{ fontWeight: 700, fontSize: 16, color: BRANDING.primaryColor }}>{BRANDING.appName}</span>
        </div>
        <span style={{ color: '#333333', fontSize: 14 }}>/</span>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#f5f5f5' }}>API Access</span>
      </header>

      <div style={S.content}>

        {/* Info */}
        <div style={{ padding: '14px 18px', borderRadius: 10, backgroundColor: `${BRANDING.primaryColor}11`, border: `1px solid ${BRANDING.primaryColor}33`, fontSize: 13, color: BRANDING.primaryColor }}>
          🔑 Use API keys to access {BRANDING.appName} programmatically. Keys grant full read access to your documents and chat endpoint.
        </div>

        {/* Generate new key */}
        <div style={S.card}>
          <p style={S.cardH}>Generate New Key</p>
          <p style={S.cardSub}>Give the key a descriptive name so you can identify it later.</p>

          <div style={{ display: 'flex', gap: 8, marginBottom: generatedKey ? 16 : 0 }}>
            <input
              style={S.input}
              placeholder="e.g. My App, CI Pipeline, Slack Bot"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && generateKey()}
              disabled={generating}
            />
            <button
              style={{ ...S.btn, opacity: (!keyName.trim() || generating) ? 0.5 : 1, cursor: (!keyName.trim() || generating) ? 'not-allowed' : 'pointer' }}
              onClick={generateKey}
              disabled={!keyName.trim() || generating}
            >
              {generating ? 'Generating…' : 'Generate'}
            </button>
          </div>

          {generatedKey && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, backgroundColor: '#111111', border: `1px solid ${BRANDING.primaryColor}44` }}>
                <code style={{ flex: 1, fontSize: 12, color: BRANDING.primaryColor, fontFamily: 'monospace', wordBreak: 'break-all' as const }}>
                  {generatedKey}
                </code>
                <button onClick={copyKey} style={{ ...S.btnGhost, flexShrink: 0, color: copied ? '#10b981' : '#888888', borderColor: copied ? '#10b98144' : '#333333' }}>
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <p style={{ fontSize: 12, color: '#ef4444', marginTop: 8 }}>
                ⚠ Save this key now — it will not be shown again.
              </p>
            </div>
          )}
        </div>

        {/* Keys table */}
        <div style={S.card}>
          <p style={{ ...S.cardH, marginBottom: 20 }}>Your API Keys</p>

          {loadingKeys ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[1, 2].map((i) => <div key={i} style={{ height: 40, borderRadius: 6, backgroundColor: '#333333', opacity: 0.4 }} />)}
            </div>
          ) : keys.length === 0 ? (
            <p style={{ fontSize: 13, color: '#555555' }}>No API keys yet. Generate one above.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['Name', 'Created', 'Last Used', 'Status', ''].map((h) => (
                      <th key={h} style={S.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k.id}>
                      <td style={S.td}>
                        <span style={{ fontWeight: 500, color: '#f5f5f5' }}>{k.name}</span>
                      </td>
                      <td style={{ ...S.td, color: '#888888' }}>{timeAgo(k.created_at)}</td>
                      <td style={{ ...S.td, color: '#888888' }}>{timeAgo(k.last_used_at)}</td>
                      <td style={S.td}>
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 999,
                          backgroundColor: k.is_active ? '#10b98122' : '#ef444422',
                          color: k.is_active ? '#10b981' : '#ef4444',
                          border: `1px solid ${k.is_active ? '#10b98144' : '#ef444444'}`,
                        }}>
                          {k.is_active ? 'Active' : 'Revoked'}
                        </span>
                      </td>
                      <td style={{ ...S.td, textAlign: 'right' }}>
                        {k.is_active && (
                          <button
                            onClick={() => revokeKey(k.id)}
                            disabled={revokingId === k.id}
                            style={{ ...S.btnDanger, opacity: revokingId === k.id ? 0.5 : 1 }}
                          >
                            {revokingId === k.id ? 'Revoking…' : 'Revoke'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* API Docs */}
        <div style={S.card}>
          <p style={S.cardH}>API Reference</p>
          <p style={S.cardSub}>All endpoints require an Authorization header with your API key.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            <div>
              <p style={{ fontSize: 13, fontWeight: 500, color: '#f5f5f5', marginBottom: 8 }}>
                <span style={{ backgroundColor: '#3b82f622', color: '#3b82f6', border: '1px solid #3b82f644', borderRadius: 4, padding: '2px 6px', fontSize: 11, fontWeight: 700, marginRight: 8 }}>POST</span>
                /api/v1/chat — Ask a question
              </p>
              <div style={S.codeBlock}>{curlChat}</div>
            </div>

            <div>
              <p style={{ fontSize: 13, fontWeight: 500, color: '#f5f5f5', marginBottom: 8 }}>
                <span style={{ backgroundColor: '#10b98122', color: '#10b981', border: '1px solid #10b98144', borderRadius: 4, padding: '2px 6px', fontSize: 11, fontWeight: 700, marginRight: 8 }}>GET</span>
                /api/v1/documents — List all documents
              </p>
              <div style={S.codeBlock}>{curlDocs}</div>
            </div>

            <div>
              <p style={{ fontSize: 13, fontWeight: 500, color: '#f5f5f5', marginBottom: 8 }}>
                <span style={{ backgroundColor: '#3b82f622', color: '#3b82f6', border: '1px solid #3b82f644', borderRadius: 4, padding: '2px 6px', fontSize: 11, fontWeight: 700, marginRight: 8 }}>POST</span>
                /api/v1/chat — Filter by document IDs
              </p>
              <div style={S.codeBlock}>{curlFiltered}</div>
            </div>

            <div style={{ padding: '12px 16px', borderRadius: 8, backgroundColor: '#1a1a1a', border: '1px solid #333333' }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: '#888888', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Response shape</p>
              <pre style={{ fontSize: 12, color: '#f5f5f5', fontFamily: 'monospace', margin: 0, lineHeight: 1.7 }}>{`{
  "answer": "string",
  "sources": [
    {
      "doc_name": "string",
      "chunk_index": number,
      "content": "string",
      "similarity": number   // 0–100
    }
  ]
}`}</pre>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
