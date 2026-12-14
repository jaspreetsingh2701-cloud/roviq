import { NextResponse } from 'next/server';
import {
  DocxDocumentParser,
  DocumentParserError,
  DocumentParserRegistry,
  PdfDocumentParser,
  analyzeAtsXray,
} from '@roviq/document-parser';
import { normalizeResume } from '@roviq/resume-schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const parsers = new DocumentParserRegistry([
  new PdfDocumentParser({ maxFileBytes: MAX_UPLOAD_BYTES }),
  new DocxDocumentParser({ maxArchiveBytes: MAX_UPLOAD_BYTES }),
]);

const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx']);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const candidate = formData.get('file');
    if (!(candidate instanceof File)) {
      return NextResponse.json({ error: 'Choose a PDF or DOCX resume to continue.' }, { status: 400 });
    }

    const extension = candidate.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return NextResponse.json({ error: 'Only PDF and DOCX files are supported.' }, { status: 415 });
    }
    if (candidate.size === 0) {
      return NextResponse.json({ error: 'The selected file is empty.' }, { status: 400 });
    }
    if (candidate.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'The file exceeds the 20 MB upload limit.' }, { status: 413 });
    }

    const format = extension as 'pdf' | 'docx';
    const parsed = await parsers.parse(format, {
      fileName: candidate.name,
      mimeType: candidate.type || (format === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
      data: new Uint8Array(await candidate.arrayBuffer()),
    });

    const normalized = normalizeResume({
      fileName: candidate.name,
      blocks: parsed.pages.flatMap((page) => page.blocks.map((block) => ({
        id: block.id,
        text: block.text,
        kind: block.kind,
        readingOrder: block.readingOrder,
        pageNumber: block.pageNumber,
        ...(block.source?.hyperlinks ? { source: { hyperlinks: block.source.hyperlinks } } : {}),
      }))),
    });

    return NextResponse.json({
      file: { name: parsed.fileName, format: parsed.format, pageCount: parsed.pageCount },
      atsXray: analyzeAtsXray(parsed),
      parser: parsed.parser,
      extractedText: parsed.text,
      pages: parsed.pages.map((page) => ({
        pageNumber: page.pageNumber,
        text: page.text,
        blocks: page.blocks.length,
      })),
      resume: normalized.resume,
      confidence: normalized.confidence,
      unassignedBlocks: normalized.unassignedBlocks,
      warnings: [...parsed.warnings.map((warning) => warning.message), ...normalized.warnings],
    });
  } catch (error) {
    if (error instanceof DocumentParserError) {
      const status = error.code === 'FILE_TOO_LARGE' ? 413
        : error.code === 'UNSUPPORTED_DOCUMENT' ? 415
        : error.code === 'INVALID_PARSER_INPUT' ? 400
        : 422;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    return NextResponse.json(
      { error: 'We could not process this document. Please check the file and try again.' },
      { status: 500 },
    );
  }
}
