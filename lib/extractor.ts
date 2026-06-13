import { extractText as unpdfExtractText } from 'unpdf';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import path from 'path';

export async function extractText(buffer: Buffer, filename: string): Promise<string> {
  const ext = path.extname(filename).toLowerCase();

  if (ext === '.pdf') {
    const uint8 = new Uint8Array(buffer);
    const { text } = await unpdfExtractText(uint8, { mergePages: true });
    return text;
  }

  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (ext === '.txt' || ext === '.md') {
    return buffer.toString('utf-8');
  }

  if (ext === '.csv') {
    return buffer.toString('utf-8');
  }

  if (ext === '.pptx') {
    const officeParser = await import('officeparser');
    const ast = await officeParser.parseOffice(buffer);
    return ast.toText();
  }

  if (ext === '.xlsx') {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const parts: string[] = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(sheet);
      if (csv.trim()) parts.push(`[Sheet: ${sheetName}]\n${csv}`);
    }
    return parts.join('\n\n');
  }

  throw new Error(`Unsupported file type: ${ext}`);
}
