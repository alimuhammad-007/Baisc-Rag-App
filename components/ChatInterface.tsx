'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from './Toast';
import { BRANDING } from '@/lib/branding';

interface Source {
  documentName: string;
  chunkIndex: number;
  content: string;
  similarity?: number;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  streaming?: boolean;
  timestamp: Date;
}

interface Props {
  selectedDocumentIds: string[];
  hasDocuments: boolean;
}

const SUGGESTIONS = [
  'Summarize this document',
  'What are the key points?',
  'List all important dates',
];

export default function ChatInterface({ selectedDocumentIds, hasDocuments }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async (text?: string) => {
    const question = (text ?? input).trim();
    if (!question || loading || !hasDocuments) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: question, timestamp: new Date() };
    const assistantId = crypto.randomUUID();
    const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '', streaming: true, timestamp: new Date() };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setLoading(true);
    if (inputRef.current) inputRef.current.style.height = 'auto';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, ...(selectedDocumentIds.length > 0 && { documentIds: selectedDocumentIds }) }),
      });

      const ct = res.headers.get('content-type') ?? '';
      if (ct.includes('application/json')) {
        const data = await res.json();
        const content = data.answer ?? data.error ?? 'No response.';
        setMessages((prev) => prev.map((m) => m.id === assistantId ? { ...m, content, sources: data.sources, streaming: false } : m));
        if (!res.ok) toast('error', data.error ?? 'Chat request failed.');
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sources: Source[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (!raw || raw === '[DONE]') continue;
          let chunk: Record<string, unknown>;
          try { chunk = JSON.parse(raw); } catch { continue; }

          if (chunk.type === 'text-delta' && typeof chunk.delta === 'string') {
            setMessages((prev) => prev.map((m) => m.id === assistantId ? { ...m, content: m.content + (chunk.delta as string) } : m));
          } else if (chunk.type === 'message-metadata') {
            const meta = chunk.messageMetadata as { sources?: Source[] };
            if (meta?.sources) sources = meta.sources;
          }
        }
      }

      setMessages((prev) => prev.map((m) => m.id === assistantId ? { ...m, sources, streaming: false } : m));
    } catch (err) {
      console.error('Chat error:', err);
      const errMsg = 'Something went wrong. Please try again.';
      setMessages((prev) => prev.map((m) => m.id === assistantId ? { ...m, content: errMsg, streaming: false } : m));
      toast('error', errMsg);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [input, loading, hasDocuments, selectedDocumentIds, toast]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const showEmpty = messages.length === 0;
  const canSend = !!input.trim() && !loading && hasDocuments;
  const accent = BRANDING.primaryColor;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', backgroundColor: '#1a1a1a' }}>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {showEmpty ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center', userSelect: 'none' }}>
            {!hasDocuments ? (
              <>
                <div style={{ fontSize: 52, marginBottom: 16 }}>📄</div>
                <p style={{ fontSize: 20, fontWeight: 600, color: '#f5f5f5' }}>Upload a document to begin</p>
                <p style={{ fontSize: 14, color: '#888888', marginTop: 8, maxWidth: 320, lineHeight: 1.6 }}>
                  Use the sidebar to upload PDF, DOCX, TXT, CSV, and more.
                </p>
              </>
            ) : (
              <>
                <p style={{ fontSize: 28, fontWeight: 600, color: '#f5f5f5', marginBottom: 28, lineHeight: 1.3 }}>
                  What would you like to know?
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 640 }}>
                  {SUGGESTIONS.map((s) => (
                    <SuggestionPill key={s} label={s} onClick={() => sendMessage(s)} accent={accent} />
                  ))}
                </div>
                {selectedDocumentIds.length > 0 && (
                  <p style={{ fontSize: 12, color: '#888888', marginTop: 20 }}>
                    Searching {selectedDocumentIds.length} selected document{selectedDocumentIds.length > 1 ? 's' : ''}
                  </p>
                )}
              </>
            )}
          </div>
        ) : (
          <div style={{ padding: '24px 40px 8px', display: 'flex', flexDirection: 'column' }}>
            {messages.map((msg) => (
              <MessageRow key={msg.id} message={msg} accent={accent} />
            ))}
            {loading && messages.at(-1)?.role !== 'assistant' && <ThinkingDots accent={accent} />}
            <div ref={bottomRef} style={{ height: 16 }} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div style={{ flexShrink: 0, padding: '12px 40px 20px', backgroundColor: '#1a1a1a' }}>
        <InputWrapper loading={loading} hasDocuments={hasDocuments} accent={accent}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={hasDocuments ? 'Ask a question…' : 'Upload a document first…'}
            rows={1}
            disabled={loading || !hasDocuments}
            style={{
              flex: 1,
              resize: 'none',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f5f5f5',
              fontSize: 15,
              lineHeight: 1.5,
              maxHeight: 200,
              fontFamily: "'Söhne','Inter',system-ui,sans-serif",
              cursor: !hasDocuments ? 'not-allowed' : 'text',
            }}
            onInput={(e) => {
              const t = e.currentTarget;
              t.style.height = 'auto';
              t.style.height = `${Math.min(t.scrollHeight, 200)}px`;
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!canSend}
            style={{
              flexShrink: 0,
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: 'none',
              cursor: canSend ? 'pointer' : 'default',
              backgroundColor: canSend ? accent : '#333333',
              color: canSend ? '#1a1a1a' : '#f5f5f5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.15s, color 0.15s',
            }}
          >
            {loading ? <SpinIcon /> : <SendIcon />}
          </button>
        </InputWrapper>
        <p style={{ fontSize: 11, color: '#888888', textAlign: 'center', marginTop: 8 }}>
          {BRANDING.footerText}
        </p>
      </div>
    </div>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────── */

function InputWrapper({ children, loading, hasDocuments, accent }: {
  children: React.ReactNode;
  loading: boolean;
  hasDocuments: boolean;
  accent: string;
}) {
  const [focused, setFocused] = useState(false);
  const active = hasDocuments && !loading;
  return (
    <div
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 8,
        backgroundColor: '#2a2a2a',
        border: `1px solid ${focused && active ? `${accent}66` : '#333333'}`,
        borderRadius: 16,
        padding: '12px 16px',
        maxWidth: 800,
        margin: '0 auto',
        transition: 'border-color 0.15s',
      }}
    >
      {children}
    </div>
  );
}

function SuggestionPill({ label, onClick, accent }: { label: string; onClick: () => void; accent: string }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: '#2a2a2a',
        border: `1px solid ${hovered ? accent : '#333333'}`,
        borderRadius: 999,
        padding: '10px 20px',
        fontSize: 14,
        color: hovered ? accent : '#f5f5f5',
        cursor: 'pointer',
        fontFamily: "'Söhne','Inter',system-ui,sans-serif",
        transition: 'border-color 0.15s, color 0.15s',
      }}
    >
      {label}
    </button>
  );
}

function MessageRow({ message, accent }: { message: Message; accent: string }) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 0' }}>
        <div style={{
          backgroundColor: '#2a2a2a',
          borderRadius: 18,
          padding: '12px 18px',
          maxWidth: '70%',
          fontSize: 15,
          color: '#f5f5f5',
          lineHeight: 1.6,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}>
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 14, padding: '12px 0', animation: 'fadeIn 0.2s ease' }}>
      <div style={{ flexShrink: 0, width: 28, height: 28, borderRadius: '50%', backgroundColor: `${accent}22`, border: `1px solid ${accent}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, marginTop: 2 }}>
        🤖
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, lineHeight: 1.75, color: '#f5f5f5', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {message.content || (message.streaming && <BlinkCursor accent={accent} />)}
        </div>

        {!message.streaming && message.sources && message.sources.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <button
              onClick={() => setSourcesOpen((v) => !v)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: accent, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: "'Söhne','Inter',system-ui,sans-serif" }}
            >
              📎 {message.sources.length} source{message.sources.length > 1 ? 's' : ''}
            </button>

            {sourcesOpen && (
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {message.sources.map((src, i) => (
                  <div
                    key={i}
                    style={{ backgroundColor: '#2a2a2a', borderLeft: `2px solid ${accent}`, borderRadius: 6, padding: '8px 12px', fontSize: 12, color: '#888888' }}
                  >
                    <div style={{ fontWeight: 500, color: '#f5f5f5', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {src.documentName}
                    </div>
                    <p style={{ lineHeight: 1.5 }}>{src.content}</p>
                    {src.similarity != null && (
                      <p style={{ marginTop: 4, color: accent, fontSize: 11 }}>{src.similarity}% match</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ThinkingDots({ accent }: { accent: string }) {
  return (
    <div style={{ display: 'flex', gap: 14, padding: '12px 0' }}>
      <div style={{ flexShrink: 0, width: 28, height: 28, borderRadius: '50%', backgroundColor: `${accent}22`, border: `1px solid ${accent}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
        🤖
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, paddingTop: 7 }}>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#888888', display: 'inline-block', animation: `bounce 1.2s ease-in-out ${delay}ms infinite` }}
          />
        ))}
      </div>
    </div>
  );
}

function BlinkCursor({ accent }: { accent: string }) {
  return (
    <span style={{ display: 'inline-block', width: 2, height: '1em', backgroundColor: accent, verticalAlign: 'text-bottom', marginLeft: 2, animation: 'blink 1s step-end infinite' }} />
  );
}

function SendIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M1 7h12M8 2l6 5-6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SpinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" style={{ animation: 'spin 0.7s linear infinite' }}>
      <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" fill="none" />
      <path d="M7 2a5 5 0 0 1 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
