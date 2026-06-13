// PREREQUISITE: The @xenova/transformers model is downloaded on first use (~25 MB).
// If the download fails or the native runtime is unavailable, a deterministic
// hash-based fallback embedding is used so the rest of the pipeline still works.

import { pipeline, env } from '@xenova/transformers';

env.allowLocalModels = false;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pipelineInstance: any = null;
let useFallback = false;

async function getEmbeddingPipeline() {
  if (useFallback) return null;
  if (!pipelineInstance) {
    try {
      console.log('[embeddings] Loading Xenova/all-MiniLM-L6-v2 model...');
      pipelineInstance = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      console.log('[embeddings] Model loaded successfully.');
    } catch (err) {
      console.warn('[embeddings] Failed to load transformer model, switching to hash fallback:', err);
      useFallback = true;
      return null;
    }
  }
  return pipelineInstance;
}

export async function getEmbedding(text: string): Promise<number[]> {
  const pipe = await getEmbeddingPipeline();

  if (pipe) {
    console.log('[embeddings] Using Xenova transformer for embedding.');
    const output = await pipe(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data as Float32Array);
  }

  console.log('[embeddings] Using hash-based fallback embedding.');
  return hashFallbackEmbedding(text);
}

function hashFallbackEmbedding(text: string): number[] {
  const dim = 384;
  const vec = new Array<number>(dim).fill(0);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    vec[i % dim] = (vec[i % dim] + c * Math.sin(i + 1)) / 2;
  }
  // Normalize to unit length so cosine similarity still works
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}
