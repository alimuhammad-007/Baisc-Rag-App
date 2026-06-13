'use client';

import { useCallback, useRef, useState } from 'react';
import { useToast } from './Toast';
import { BRANDING } from '@/lib/branding';

interface UploadResult {
  documentId: string;
  chunkCount: number;
  fileName: string;
}

interface Props {
  docCount: number;
  onUploaded: (result: UploadResult) => void;
}

type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number; fileName: string }
  | { status: 'success'; result: UploadResult }
  | { status: 'error'; message: string };

const ALLOWED = ['.pdf', '.docx', '.txt', '.md', '.csv', '.pptx', '.xlsx'];

export default function UploadZone({ docCount, onUploaded }: Props) {
  const [state, setState] = useState<UploadState>({ status: 'idle' });
  const [dragging, setDragging] = useState(false);
  const [hovering, setHovering] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const accent = BRANDING.primaryColor;
  const maxMB = BRANDING.maxFileSizeMB;

  const upload = useCallback(async (file: File) => {
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED.includes(ext)) {
      toast('error', 'Accepted: PDF, DOCX, TXT, MD, CSV, PPTX, XLSX.');
      setState({ status: 'error', message: 'Unsupported file type.' });
      return;
    }
    if (file.size > maxMB * 1024 * 1024) {
      toast('error', `File must be under ${maxMB} MB.`);
      setState({ status: 'error', message: `File must be under ${maxMB} MB.` });
      return;
    }

    setState({ status: 'uploading', progress: 0, fileName: file.name });

    await new Promise<void>((resolve) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append('file', file);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          setState({ status: 'uploading', progress: Math.round((e.loaded / e.total) * 90), fileName: file.name });
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText);
          const result: UploadResult = { documentId: data.documentId, chunkCount: data.chunkCount, fileName: file.name };
          setState({ status: 'success', result });
          toast('success', `"${file.name}" indexed — ${data.chunkCount} chunks.`);
          onUploaded(result);
        } else {
          const msg = (() => { try { return JSON.parse(xhr.responseText).error; } catch { return 'Upload failed.'; } })();
          setState({ status: 'error', message: msg });
          toast('error', msg);
        }
        resolve();
      });

      xhr.addEventListener('error', () => {
        const msg = 'Network error during upload.';
        setState({ status: 'error', message: msg });
        toast('error', msg);
        resolve();
      });

      xhr.open('POST', '/api/upload');
      xhr.send(fd);
    });
  }, [maxMB, onUploaded, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  }, [upload]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
    e.target.value = '';
  }, [upload]);

  const reset = () => setState({ status: 'idle' });

  const isIdle = state.status === 'idle';
  const borderColor = dragging ? accent : (hovering && isIdle) ? accent : '#333333';

  return (
    <div style={{ padding: '12px', borderTop: '1px solid #333333', flexShrink: 0 }}>

      {state.status === 'success' ? (
        <div style={{ padding: '12px', borderRadius: 12, border: `1px solid ${accent}33`, backgroundColor: `${accent}0d` }}>
          <p style={{ fontSize: 13, fontWeight: 500, color: accent }}>Indexed successfully</p>
          <p style={{ fontSize: 11, color: '#f5f5f5', opacity: 0.7, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {state.result.fileName}
          </p>
          <p style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>{state.result.chunkCount} chunks</p>
          <button
            onClick={reset}
            style={{ fontSize: 11, color: accent, background: 'none', border: 'none', cursor: 'pointer', marginTop: 8, padding: 0, fontFamily: 'inherit' }}
          >
            Upload another
          </button>
        </div>

      ) : (
        <div
          onClick={() => isIdle && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
          style={{
            padding: '12px',
            borderRadius: 12,
            border: `1px dashed ${borderColor}`,
            backgroundColor: dragging ? `${accent}0a` : 'transparent',
            textAlign: 'center',
            cursor: isIdle ? 'pointer' : 'default',
            transition: 'border-color 0.15s, background-color 0.15s',
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md,.csv,.pptx,.xlsx"
            style={{ display: 'none' }}
            onChange={handleChange}
          />

          {isIdle && (
            <>
              <p style={{ fontSize: 13, color: '#f5f5f5' }}>Upload document</p>
              <p style={{ fontSize: 11, color: '#888888', marginTop: 4 }}>PDF · DOCX · TXT · CSV · XLSX</p>
            </>
          )}

          {state.status === 'uploading' && (
            <div>
              <p style={{ fontSize: 12, color: '#f5f5f5', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {state.fileName}
              </p>
              <div style={{ height: 3, borderRadius: 999, backgroundColor: '#333333', marginTop: 8, overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: 999, backgroundColor: accent, width: `${state.progress}%`, transition: 'width 0.3s ease' }} />
              </div>
              <p style={{ fontSize: 11, color: '#888888', marginTop: 6 }}>
                {state.progress < 90 ? `Uploading ${state.progress}%` : 'Processing…'}
              </p>
            </div>
          )}

          {state.status === 'error' && (
            <div>
              <p style={{ fontSize: 12, color: '#ef4444' }}>{state.message}</p>
              <button
                onClick={(e) => { e.stopPropagation(); reset(); }}
                style={{ fontSize: 11, color: '#888888', background: 'none', border: 'none', cursor: 'pointer', marginTop: 6, padding: 0, fontFamily: 'inherit' }}
              >
                Try again
              </button>
            </div>
          )}
        </div>
      )}

      <p style={{ fontSize: 11, color: '#888888', textAlign: 'center', marginTop: 8 }}>
        {docCount} documents uploaded
      </p>
    </div>
  );
}
