'use client';

import { useState } from 'react';
import { ToastProvider } from '@/components/Toast';
import DocumentList from '@/components/DocumentList';
import UploadZone from '@/components/UploadZone';
import ChatInterface from '@/components/ChatInterface';
import UrlScrapeZone from '@/components/UrlScrapeZone';
import { BRANDING } from '@/lib/branding';

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [docCount, setDocCount] = useState(0);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [mobileView, setMobileView] = useState<'chat' | 'docs'>('chat');

  const hasDocuments = docCount > 0;

  function handleUploaded() {
    setDocCount((n) => n + 1);
    setRefreshKey((k) => k + 1);
    setMobileView('chat');
  }

  const S: Record<string, React.CSSProperties> = {
    root:     { display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#1a1a1a', color: '#f5f5f5', fontFamily: "'Söhne','Inter',system-ui,sans-serif", overflow: 'hidden' },
    nav:      { height: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', backgroundColor: '#111111', borderBottom: '1px solid #333333', flexShrink: 0, zIndex: 10 },
    logo:     { display: 'flex', alignItems: 'center', gap: 10 },
    logoIcon: { width: 28, height: 28, borderRadius: 6, backgroundColor: `${BRANDING.primaryColor}15`, border: `1px solid ${BRANDING.primaryColor}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 },
    logoText: { fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em', color: BRANDING.primaryColor },
    navRight: { display: 'flex', alignItems: 'center', gap: 12 },
    docCounter: { fontSize: 12, color: '#888888' },
    body:     { display: 'flex', flex: 1, overflow: 'hidden' },
    sidebar:  { width: 260, minWidth: 260, backgroundColor: '#111111', borderRight: '1px solid #333333', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 },
    main:     { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', backgroundColor: '#1a1a1a' },
  };

  return (
    <ToastProvider>
      <style>{`
        @media (max-width: 768px) {
          .dc-sidebar { display: ${mobileView === 'docs' ? 'flex' : 'none'} !important; width: 100% !important; min-width: unset !important; }
          .dc-main    { display: ${mobileView === 'chat' ? 'flex' : 'none'} !important; }
          .dc-mobnav  { display: flex !important; }
        }
        @media (min-width: 769px) {
          .dc-sidebar { display: flex !important; }
          .dc-main    { display: flex !important; }
          .dc-mobnav  { display: none !important; }
        }
      `}</style>

      <div style={S.root}>
        <nav style={S.nav}>
          <div style={S.logo}>
            <div style={S.logoIcon}>{BRANDING.logoEmoji}</div>
            <span style={S.logoText}>{BRANDING.appName}</span>
          </div>

          <div style={S.navRight}>
            <div className="dc-mobnav" style={{ display: 'none', gap: 2, backgroundColor: '#2a2a2a', border: '1px solid #333333', borderRadius: 8, padding: 3 }}>
              {(['chat', 'docs'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setMobileView(tab)}
                  style={{
                    padding: '4px 12px', fontSize: 12, fontWeight: 500, borderRadius: 5,
                    border: 'none', cursor: 'pointer', textTransform: 'capitalize',
                    backgroundColor: mobileView === tab ? '#ffffff15' : 'transparent',
                    color: mobileView === tab ? '#f5f5f5' : '#888888',
                    fontFamily: 'inherit', transition: 'all 0.15s',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
            {([
              { href: '/analytics', label: '📊 Analytics' },
              { href: '/api-keys',  label: '🔑 API Keys'  },
              { href: '/branding',  label: '🎨 Branding'  },
            ] as const).map(({ href, label }) => (
              <a key={href} href={href} style={{ fontSize: 12, color: BRANDING.primaryColor, textDecoration: 'none', backgroundColor: '#ffffff10', border: '1px solid #ffffff30', borderRadius: 8, padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {label}
              </a>
            ))}
            <span style={S.docCounter}>{docCount} docs</span>
          </div>
        </nav>

        <div style={S.body}>
          <aside className="dc-sidebar" style={S.sidebar}>
            <DocumentList
              selectedIds={selectedDocIds}
              onSelectionChange={setSelectedDocIds}
              onDocCountChange={setDocCount}
              refreshTrigger={refreshKey}
            />
            <UploadZone docCount={docCount} onUploaded={handleUploaded} />
            <UrlScrapeZone onScraped={handleUploaded} />
          </aside>

          <main className="dc-main" style={S.main}>
            <ChatInterface
              selectedDocumentIds={selectedDocIds}
              hasDocuments={hasDocuments}
            />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
