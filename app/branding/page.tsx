'use client';

import { useState } from 'react';
import { BRANDING } from '@/lib/branding';

interface BrandingVar {
  key: string;
  value: string;
  description: string;
}

const VARS: BrandingVar[] = [
  { key: 'NEXT_PUBLIC_APP_NAME',          value: BRANDING.appName,                description: 'Application name in header, tabs, and emails' },
  { key: 'NEXT_PUBLIC_APP_TAGLINE',       value: BRANDING.appTagline,             description: 'Short description shown on the empty chat state' },
  { key: 'NEXT_PUBLIC_PRIMARY_COLOR',     value: BRANDING.primaryColor,           description: 'Accent color (6-digit hex) for buttons, borders, highlights' },
  { key: 'NEXT_PUBLIC_LOGO_EMOJI',        value: BRANDING.logoEmoji,              description: 'Emoji or single character used as the app logo icon' },
  { key: 'NEXT_PUBLIC_COMPANY_NAME',      value: BRANDING.companyName,            description: 'Agency / company name shown in footer and branding' },
  { key: 'NEXT_PUBLIC_SUPPORT_EMAIL',     value: BRANDING.supportEmail,           description: 'Support contact email shown to users' },
  { key: 'NEXT_PUBLIC_MAX_FILE_SIZE_MB',  value: String(BRANDING.maxFileSizeMB),  description: 'Maximum upload file size in megabytes (numeric)' },
  { key: 'NEXT_PUBLIC_FOOTER_TEXT',       value: BRANDING.footerText,             description: 'Disclaimer shown below the chat input on every page' },
];

export default function BrandingPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyKey(key: string) {
    navigator.clipboard.writeText(key).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    });
  }

  const accent = BRANDING.primaryColor;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1a1a1a', color: '#f5f5f5', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* Header */}
      <header style={{ height: 56, display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', backgroundColor: '#111111', borderBottom: '1px solid #333333', position: 'sticky', top: 0, zIndex: 10 }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#888888', textDecoration: 'none', padding: '4px 8px', borderRadius: 6, border: '1px solid #ffffff20', backgroundColor: '#ffffff08' }}>
          ← Back
        </a>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: `${accent}15`, border: `1px solid ${accent}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
            {BRANDING.logoEmoji}
          </div>
          <span style={{ fontWeight: 700, fontSize: 16, color: accent }}>{BRANDING.appName}</span>
        </div>
        <span style={{ color: '#333333', fontSize: 14 }}>/</span>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#f5f5f5' }}>Branding</span>
      </header>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 28 }}>

        {/* Info */}
        <div style={{ padding: '14px 18px', borderRadius: 10, backgroundColor: `${accent}11`, border: `1px solid ${accent}33`, fontSize: 13, color: accent }}>
          🎨 Set these environment variables in <code style={{ fontFamily: 'monospace', backgroundColor: '#00000033', padding: '1px 5px', borderRadius: 4 }}>.env.local</code> to white-label this app for any client. Restart the dev server after changes.
        </div>

        {/* Live preview */}
        <div style={{ backgroundColor: '#2a2a2a', border: '1px solid #333333', borderRadius: 12, padding: 24 }}>
          <p style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#888888', marginBottom: 20 }}>
            Live Preview
          </p>

          {/* Mini navbar */}
          <div style={{ borderRadius: 10, border: '1px solid #333333', overflow: 'hidden', marginBottom: 24 }}>
            <div style={{ height: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', backgroundColor: '#111111', borderBottom: '1px solid #333333' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: `${accent}15`, border: `1px solid ${accent}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                  {BRANDING.logoEmoji}
                </div>
                <span style={{ fontWeight: 700, fontSize: 16, color: accent }}>{BRANDING.appName}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: accent, backgroundColor: '#ffffff10', border: '1px solid #ffffff30', borderRadius: 8, padding: '4px 10px' }}>📊 Analytics</span>
                <span style={{ fontSize: 12, color: accent, backgroundColor: '#ffffff10', border: '1px solid #ffffff30', borderRadius: 8, padding: '4px 10px' }}>🔑 API Keys</span>
                <span style={{ fontSize: 12, color: '#888888' }}>3 docs</span>
              </div>
            </div>
            <div style={{ height: 80, backgroundColor: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 13, color: '#555555' }}>{BRANDING.appTagline}</span>
            </div>
          </div>

          {/* Color swatch + footer text */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
            <div>
              <p style={{ fontSize: 12, color: '#888888', marginBottom: 10 }}>Primary Color</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: accent, border: '1px solid #333333', flexShrink: 0 }} />
                <div>
                  <code style={{ fontSize: 14, fontFamily: 'monospace', color: '#f5f5f5' }}>{accent}</code>
                  <p style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>NEXT_PUBLIC_PRIMARY_COLOR</p>
                </div>
              </div>
            </div>
            <div>
              <p style={{ fontSize: 12, color: '#888888', marginBottom: 10 }}>Footer Disclaimer</p>
              <p style={{ fontSize: 12, color: '#888888', fontStyle: 'italic', lineHeight: 1.5 }}>&ldquo;{BRANDING.footerText}&rdquo;</p>
            </div>
            <div>
              <p style={{ fontSize: 12, color: '#888888', marginBottom: 10 }}>Send Button</p>
              <button style={{ width: 36, height: 36, borderRadius: '50%', border: 'none', backgroundColor: accent, color: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'default', fontSize: 14 }}>
                →
              </button>
            </div>
          </div>
        </div>

        {/* Env vars table */}
        <div style={{ backgroundColor: '#2a2a2a', border: '1px solid #333333', borderRadius: 12, padding: 24 }}>
          <p style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#888888', marginBottom: 20 }}>
            Environment Variables
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  {['Variable', 'Current Value', 'Description'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', padding: '0 12px 12px', color: '#555555', fontWeight: 600, borderBottom: '1px solid #333333', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {VARS.map((v, i) => (
                  <tr key={v.key} style={{ backgroundColor: i % 2 === 0 ? 'transparent' : '#1a1a1a22' }}>
                    <td style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <code style={{ fontSize: 11, fontFamily: 'monospace', color: accent, backgroundColor: `${accent}11`, padding: '2px 6px', borderRadius: 4 }}>
                          {v.key}
                        </code>
                        <button
                          onClick={() => copyKey(v.key)}
                          style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, border: '1px solid #333333', backgroundColor: 'transparent', color: copiedKey === v.key ? '#10b981' : '#888888', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}
                        >
                          {copiedKey === v.key ? '✓' : 'copy'}
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                      <span style={{ fontSize: 13, color: '#f5f5f5', wordBreak: 'break-all' }}>{v.value}</span>
                    </td>
                    <td style={{ padding: '10px 12px', color: '#888888', verticalAlign: 'top' }}>{v.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* .env.local snippet */}
        <div style={{ backgroundColor: '#2a2a2a', border: '1px solid #333333', borderRadius: 12, padding: 24 }}>
          <p style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#888888', marginBottom: 16 }}>
            .env.local Template
          </p>
          <pre style={{ backgroundColor: '#111111', border: '1px solid #333333', borderRadius: 8, padding: 16, fontFamily: 'monospace', fontSize: 12, color: '#f5f5f5', overflowX: 'auto', lineHeight: 1.8, margin: 0 }}>
{`# ── Branding ─────────────────────────────────
NEXT_PUBLIC_APP_NAME=${BRANDING.appName}
NEXT_PUBLIC_APP_TAGLINE=${BRANDING.appTagline}
NEXT_PUBLIC_PRIMARY_COLOR=${BRANDING.primaryColor}
NEXT_PUBLIC_LOGO_EMOJI=${BRANDING.logoEmoji}
NEXT_PUBLIC_COMPANY_NAME=${BRANDING.companyName}
NEXT_PUBLIC_SUPPORT_EMAIL=${BRANDING.supportEmail}
NEXT_PUBLIC_MAX_FILE_SIZE_MB=${BRANDING.maxFileSizeMB}
NEXT_PUBLIC_FOOTER_TEXT=${BRANDING.footerText}`}
          </pre>
        </div>

        <p style={{ fontSize: 12, color: '#555555', textAlign: 'center' }}>{BRANDING.companyName} · {BRANDING.supportEmail}</p>
      </div>
    </div>
  );
}
