export interface TextChunk {
  content: string;
  chunkIndex: number;
}

export function chunkText(text: string, chunkSize = 800, overlap = 100): TextChunk[] {
  const chunks: TextChunk[] = [];
  let start = 0;
  let chunkIndex = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push({ content: text.slice(start, end), chunkIndex });
    if (end === text.length) break;
    start = end - overlap;
    chunkIndex++;
  }

  return chunks;
}
