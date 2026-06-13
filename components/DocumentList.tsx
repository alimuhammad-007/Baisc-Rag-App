'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from './Toast';

interface Document {
  id: string;
  name: string;
  file_type: string | null;
  chunk_count: number;
  created_at: string;
}

interface Props {
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onDocCountChange?: (count: number) => void;
  refreshTrigger?: number;
}

function fileEmoji(name: string, fileType?: string | null): string {
  if (fileType === 'url') return '🌐';
  const ext = name.toLowerCase().slice(name.lastIndexOf('.'));
  if (ext === '.pdf')  return '📄';
  if (ext === '.docx') return '📝';
  if (ext === '.pptx') return '📑';
  if (ext === '.xlsx' || ext === '.csv') return '📊';
  return '📃';
}

function displayName(name: string, fileType?: string | null): string {
  if (fileType === 'url') {
    try { return new URL(name).hostname; } catch { /* not a URL, show title */ }
  }
  return name;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function DocumentList({ selectedIds, onSelectionChange, onDocCountChange, refreshTrigger }: Props) {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/documents');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to fetch documents');
      const fetched = json as Document[];
      setDocs(fetched);
      onDocCountChange?.(fetched.length);
    } catch (err) {
      console.error('DocumentList fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [onDocCountChange]);

  useEffect(() => { fetchDocs(); }, [fetchDocs, refreshTrigger]);

  const toggleSelect = (id: string) => {
    onSelectionChange(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
    );
  };

  const handleDelete = async (doc: Document, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(doc.id);
    try {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(doc.id)}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error((json as { error?: string }).error ?? 'Delete failed');
      }
      toast('info', `"${doc.name}" removed.`);
      onSelectionChange(selectedIds.filter((id) => id !== doc.id));
      await fetchDocs();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (!docs.length || clearingAll) return;
    setClearingAll(true);
    try {
      const res = await fetch('/api/documents', { method: 'DELETE' });
      if (res.ok) {
        toast('info', 'All documents cleared.');
        onSelectionChange([]);
        await fetchDocs();
      } else {
        const data = await res.json().catch(() => ({}));
        toast('error', (data as { error?: string }).error ?? 'Failed to clear.');
      }
    } catch {
      toast('error', 'Network error.');
    }
    setClearingAll(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ padding: '16px 12px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#888888' }}>
          Documents
          {docs.length > 0 && <span style={{ fontWeight: 400, marginLeft: 4, color: '#888888' }}>({docs.length})</span>}
        </span>
        {docs.length > 0 && (
          <ClearAllBtn onClick={handleClearAll} disabled={clearingAll} clearing={clearingAll} />
        )}
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 8px' }}>
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ height: 44, borderRadius: 8, backgroundColor: '#2a2a2a', opacity: 0.4 }} />
            ))}
          </div>
        )}

        {!loading && docs.length === 0 && (
          <div style={{ padding: '32px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
            <p style={{ fontSize: 13, color: '#888888' }}>No documents yet</p>
            <p style={{ fontSize: 11, color: '#888888', opacity: 0.6, marginTop: 4 }}>Upload PDF, DOCX, TXT&hellip;</p>
          </div>
        )}

        {!loading && docs.map((doc) => {
          const selected = selectedIds.includes(doc.id);
          const deleting = deletingId === doc.id;
          const hovered = hoveredId === doc.id;

          return (
            <div
              key={doc.id}
              onClick={() => toggleSelect(doc.id)}
              onMouseEnter={() => setHoveredId(doc.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                backgroundColor: selected ? '#ffffff12' : hovered ? '#2a2a2a' : 'transparent',
                borderLeft: `3px solid ${selected ? '#ffffff' : 'transparent'}`,
                transition: 'background-color 0.12s, border-color 0.12s',
                marginBottom: 2,
                userSelect: 'none',
              }}
            >
              <span style={{ fontSize: 16, flexShrink: 0, lineHeight: 1 }}>{fileEmoji(doc.name, doc.file_type)}</span>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, color: '#f5f5f5', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                  {displayName(doc.name, doc.file_type)}
                </p>
                <p style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>
                  {doc.chunk_count} chunks · {formatDate(doc.created_at)}
                </p>
              </div>

              {deleting && (
                <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid #333333', borderTopColor: '#ffffff', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
              )}
              {!deleting && hovered && (
                <DeleteBtn onClick={(e) => handleDelete(doc, e)} />
              )}
            </div>
          );
        })}
      </div>

      {/* Selection footer */}
      {selectedIds.length > 0 && (
        <div style={{ padding: '8px 12px', borderTop: '1px solid #333333', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <span style={{ fontSize: 11, color: '#888888' }}>
            {selectedIds.length}/{docs.length} selected
          </span>
          <button
            onClick={() => onSelectionChange([])}
            style={{ fontSize: 11, color: '#ffffff', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
          >
            Clear filter
          </button>
        </div>
      )}
    </div>
  );
}

function ClearAllBtn({ onClick, disabled, clearing }: { onClick: () => void; disabled: boolean; clearing: boolean }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        fontSize: 11,
        color: hovered ? '#ef4444' : '#ffffff',
        background: 'none',
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        padding: 0,
        fontFamily: 'inherit',
        opacity: disabled ? 0.4 : 1,
        transition: 'color 0.15s',
      }}
    >
      {clearing ? 'Clearing…' : 'Clear all'}
    </button>
  );
}

function DeleteBtn({ onClick }: { onClick: (e: React.MouseEvent) => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Delete"
      style={{
        flexShrink: 0,
        width: 22,
        height: 22,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 4,
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: hovered ? '#ef4444' : '#888888',
        padding: 0,
        transition: 'color 0.12s',
      }}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M2 3h8M5 3V2h2v1M4 3v6.5a.5.5 0 00.5.5h3a.5.5 0 00.5-.5V3"
          stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
