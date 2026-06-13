'use client';

import { useState } from 'react';
import { useToast } from './Toast';

interface Props {
  onScraped: () => void;
}

type ScrapeState = 'idle' | 'loading' | 'success' | 'error';

export default function UrlScrapeZone({ onScraped }: Props) {
  const [url, setUrl] = useState('');
  const [state, setState] = useState<ScrapeState>('idle');
  const [lastTitle, setLastTitle] = useState('');
  const { toast } = useToast();

  async function handleScrape() {
    const trimmed = url.trim();
    if (!trimmed) return;

    setState('loading');
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState('error');
        toast('error', data.error ?? 'Scrape failed.');
        return;
      }
      setLastTitle(data.title ?? trimmed);
      setUrl('');
      setState('success');
      toast('success', `"${data.title}" indexed — ${data.chunkCount} chunks.`);
      onScraped();
      setTimeout(() => setState('idle'), 3000);
    } catch {
      setState('error');
      toast('error', 'Network error during scrape.');
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleScrape();
  }

  const loading = state === 'loading';

  return (
    <div style={{ padding: '0 12px 12px', flexShrink: 0 }}>
      <p style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#888888', marginBottom: 8 }}>
        Add Web URL
      </p>

      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type="url"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setState('idle'); }}
          onKeyDown={handleKeyDown}
          placeholder="https://example.com"
          disabled={loading}
          style={{
            flex: 1,
            fontSize: 12,
            padding: '7px 10px',
            borderRadius: 8,
            border: '1px solid #333333',
            backgroundColor: '#1a1a1a',
            color: '#f5f5f5',
            outline: 'none',
            fontFamily: 'inherit',
            opacity: loading ? 0.5 : 1,
          }}
        />
        <button
          onClick={handleScrape}
          disabled={loading || !url.trim()}
          style={{
            fontSize: 12,
            fontWeight: 500,
            padding: '7px 12px',
            borderRadius: 8,
            border: 'none',
            backgroundColor: loading ? '#333333' : '#ffffff',
            color: loading ? '#888888' : '#1a1a1a',
            cursor: loading || !url.trim() ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
            flexShrink: 0,
            transition: 'background-color 0.15s',
            opacity: !url.trim() ? 0.5 : 1,
          }}
        >
          {loading ? '…' : 'Scrape'}
        </button>
      </div>

      {state === 'success' && (
        <p style={{ fontSize: 11, color: '#ffffff', marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          ✓ {lastTitle}
        </p>
      )}
      {state === 'error' && (
        <p style={{ fontSize: 11, color: '#ef4444', marginTop: 6 }}>
          Failed — check the URL and try again.
        </p>
      )}
    </div>
  );
}
