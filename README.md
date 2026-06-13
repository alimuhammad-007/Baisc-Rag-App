# DocChat — RAG app

Chat with your PDF and DOCX documents. Upload files, ask questions, get answers cited by source chunk.

**Stack:** Next.js 14 · Supabase (pgvector) · Groq (llama-3.3-70b-versatile) · @xenova/transformers (local embeddings)

---

## Setup

### 1. Clone and install

```bash
git clone <your-repo-url>
cd rag-app
npm install
```

> First run downloads the `all-MiniLM-L6-v2` ONNX model (~25 MB) on the initial upload request.

---

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open the **SQL Editor** (left sidebar).
3. Click **New query**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.

   This creates:
   - `vector` extension
   - `documents` table
   - `chunks` table with `vector(384)` embeddings
   - `match_chunks` similarity-search function

4. Create a Storage bucket:
   - Go to **Storage** → **New bucket**
   - Name it `documents`
   - Check **Public bucket** (so file URLs are readable)

---

### 3. Fill in environment variables

Copy `.env.local` and add your keys:

```bash
# Supabase — Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # Settings → API → service_role (keep secret)

# Groq — console.groq.com → API Keys
GROQ_API_KEY=gsk_...
```

> `SUPABASE_SERVICE_ROLE_KEY` is only used server-side and bypasses Row Level Security — never expose it to the browser.

---

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Usage

1. **Upload** a PDF or DOCX (max 10 MB, max 10 documents total) using the sidebar.
2. Optionally **select** documents with the checkboxes to restrict the search scope.
3. **Ask a question** in the chat box — the answer streams back with cited source chunks.
4. Click **Sources** below any answer to expand the retrieved chunks.
5. **Delete** individual documents with the trash icon, or wipe everything with **Clear all**.

---

## Architecture

```
Upload flow
  Browser → POST /api/upload (FormData)
          → Supabase Storage (raw file)
          → lib/extractor.ts (pdf-parse / mammoth → plain text)
          → lib/chunker.ts (800-char chunks, 100-char overlap)
          → lib/embeddings.ts (@xenova/transformers → 384-dim vectors)
          → Supabase DB: documents + chunks rows

Chat flow
  Browser → POST /api/chat { question, documentIds? }
          → lib/embeddings.ts (embed question)
          → Supabase RPC match_chunks (pgvector cosine similarity)
          → Groq llama-3.3-70b-versatile (streamed)
          → AI SDK v6 UI Message Stream (SSE)
          → Browser SSE reader → streaming text + sources
```

---

## Limits & notes

| Constraint | Value |
|---|---|
| Max documents | 10 |
| Max file size | 10 MB |
| Chunk size | 800 chars |
| Chunk overlap | 100 chars |
| Retrieved chunks per query | 5 |
| Embedding model | `Xenova/all-MiniLM-L6-v2` (384 dims) |
| LLM | `llama-3.3-70b-versatile` via Groq |

The embedding model is downloaded once and cached by `@xenova/transformers` on first use. Subsequent uploads reuse the cached ONNX model in memory.

---

## White-Label Configuration

All visual identity is controlled via `NEXT_PUBLIC_*` environment variables. Set them in `.env.local` and restart the dev server — no code changes required.

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | `DocChat` | Application name shown in the header and browser tab |
| `NEXT_PUBLIC_APP_TAGLINE` | `Chat with your documents` | Subtitle on the empty chat screen |
| `NEXT_PUBLIC_PRIMARY_COLOR` | `#f5c542` | Accent color (6-digit hex) for buttons, highlights, borders |
| `NEXT_PUBLIC_LOGO_EMOJI` | `✦` | Emoji or character used as the app logo icon |
| `NEXT_PUBLIC_COMPANY_NAME` | `Powered by Apex Automation` | Agency name shown in the branding page footer |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | `apex.automation.work@gmail.com` | Support email shown to users |
| `NEXT_PUBLIC_MAX_FILE_SIZE_MB` | `50` | Maximum upload file size in megabytes |
| `NEXT_PUBLIC_FOOTER_TEXT` | `AI can make mistakes. Verify important information.` | Disclaimer shown below the chat input |

**Example — rebrand for a law firm client:**

```env
NEXT_PUBLIC_APP_NAME=LexBot
NEXT_PUBLIC_APP_TAGLINE=Ask your legal documents anything
NEXT_PUBLIC_PRIMARY_COLOR=#2563eb
NEXT_PUBLIC_LOGO_EMOJI=⚖️
NEXT_PUBLIC_COMPANY_NAME=Powered by Apex Automation
NEXT_PUBLIC_SUPPORT_EMAIL=support@lexbot.com
NEXT_PUBLIC_MAX_FILE_SIZE_MB=100
NEXT_PUBLIC_FOOTER_TEXT=LexBot may make errors. Always consult a qualified attorney.
```

Visit `/branding` in the running app for a live preview and copy-able env var names.
