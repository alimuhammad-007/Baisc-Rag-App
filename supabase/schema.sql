-- ============================================================
-- RAG App — Supabase Schema
-- ============================================================
-- HOW TO RUN:
--   1. Open your Supabase project dashboard.
--   2. Go to the SQL Editor (left sidebar → SQL Editor).
--   3. Click "New query".
--   4. Paste the entire contents of this file.
--   5. Click "Run" (or press Ctrl+Enter / Cmd+Enter).
--
-- REQUIREMENTS:
--   • Your Supabase project must be on a plan that supports
--     pgvector (available on all paid plans and the free tier
--     with projects created after pgvector was enabled).
--   • Run this script once. Re-running is safe because every
--     statement uses IF NOT EXISTS / OR REPLACE guards.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Extensions
-- ------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS vector;


-- ------------------------------------------------------------
-- 2. Tables
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS documents (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  file_url    text        NOT NULL,
  file_type   text,
  chunk_count integer     DEFAULT 0,
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chunks (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid        REFERENCES documents(id) ON DELETE CASCADE,
  content     text        NOT NULL,
  embedding   vector(384),
  chunk_index integer,
  created_at  timestamptz DEFAULT now()
);


-- ------------------------------------------------------------
-- 3. Similarity search function
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION match_chunks(
  query_embedding vector,
  match_count     int
)
RETURNS TABLE (
  id          uuid,
  document_id uuid,
  content     text,
  chunk_index integer,
  similarity  float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    id,
    document_id,
    content,
    chunk_index,
    1 - (embedding <=> query_embedding) AS similarity
  FROM chunks
  ORDER BY embedding <=> query_embedding
  LIMIT match_count;
$$;


-- ------------------------------------------------------------
-- 4. Row Level Security
--    Disabled — the app uses the service role key which bypasses
--    RLS regardless, but keeping it off makes intent explicit.
-- ------------------------------------------------------------

ALTER TABLE documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE chunks    DISABLE ROW LEVEL SECURITY;
