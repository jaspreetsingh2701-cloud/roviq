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

    // Normalize from reconstructed PDF lines, not raw PDF.js fragments.
    // Raw fragments frequently split words and columns into unrelated tokens.
    // Keep the original fragment IDs attached to every line for traceability.
    const reconstructedBlocks = parsed.reconstruction?.pages.flatMap((page) =>
      page.lines.map((line) => ({
        id: line.id,
        text: line.text,
        kind: /^(summary|professional summary|profile|objective|skills|technical skills|core skills|key skills|technical competencies|experience|work experience|employment|professional experience|education|academic|certifications|certificates|projects|personal projects)\\s*:?$/i.test(line.text.trim())
          ? 'heading' as const
          : 'paragraph' as const,
        readingOrder: line.readingOrder,
        pageNumber: line.pageNumber,
        sourceBlockIds: line.sourceBlockIds,
      })),
    );
    const normalized = normalizeResume({
      fileName: candidate.name,
      blocks: reconstructedBlocks?.length
        ? reconstructedBlocks
        : parsed.pages.flatMap((page) => page.blocks.map((block) => ({
            id: block.id,
            text: block.text,
            kind: block.kind,
            readingOrder: block.readingOrder,
            pageNumber: block.pageNumber,
            sourceBlockIds: [block.id],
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
      if (error.code === 'PARSER_FAILURE') {
        const cause = error.cause;
        console.error('[resume-parser] PDF parser failure', {
          code: error.code,
          message: error.message,
          causeName: cause instanceof Error ? cause.name : undefined,
          causeMessage: cause instanceof Error ? cause.message : cause ? String(cause) : undefined,
          causeStack: cause instanceof Error ? cause.stack : undefined,
        });
      }

      const status = error.code === 'FILE_TOO_LARGE' ? 413
        : error.code === 'UNSUPPORTED_DOCUMENT' ? 415
        : error.code === 'INVALID_PARSER_INPUT' ? 400
        : 422;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    // Keep implementation details in server logs while returning a safe,
    // actionable message to the browser. This makes parser failures diagnosable.
    console.error('[resume-parser] Unexpected extraction failure', {
      name: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      cause: error instanceof Error && error.cause instanceof Error
        ? { name: error.cause.name, message: error.cause.message, stack: error.cause.stack }
        : undefined,
    });
    return NextResponse.json(
      {
        error: 'We could not extract this PDF. Please try another PDF with selectable text. If the problem continues, share the server log with support.',
        code: 'PARSER_FAILURE',
      },
      { status: 500 },
    );
  }
}
