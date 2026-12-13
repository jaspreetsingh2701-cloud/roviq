import JSZip from 'jszip';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { DocumentParserError } from './errors.js';

const DEFAULT_MAX_ARCHIVE_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_ENTRIES = 250;
const DEFAULT_MAX_UNCOMPRESSED_BYTES = 40 * 1024 * 1024;
const DEFAULT_MAX_XML_PART_BYTES = 10 * 1024 * 1024;

const REQUIRED_PARTS = ['[Content_Types].xml', 'word/document.xml'] as const;

interface JSZipInternalData {
  readonly uncompressedSize?: number;
}

export interface DocxPackageReaderOptions {
  readonly maxArchiveBytes?: number;
  readonly maxEntries?: number;
  readonly maxUncompressedBytes?: number;
  readonly maxXmlPartBytes?: number;
}

export interface DocxPackage {
  readonly contentTypesXml: string;
  readonly documentXml: string;
  readonly optionalParts: ReadonlyMap<string, string>;
  readonly entryNames: readonly string[];
}

function resourceLimit(message: string): DocumentParserError {
  return new DocumentParserError('DOCX_RESOURCE_LIMIT_EXCEEDED', message);
}

function isXmlPart(name: string): boolean {
  return name.toLowerCase().endsWith('.xml') || name.toLowerCase().endsWith('.rels');
}

/**
 * JSZip retains the ZIP central-directory uncompressed size on its internal
 * entry descriptor. The package pins JSZip, and this guard deliberately fails
 * closed if that metadata is absent or invalid rather than undercounting bytes.
 */
function getDeclaredUncompressedSize(entry: JSZip.JSZipObject): number | undefined {
  const internalData = (entry as JSZip.JSZipObject & {
    _data?: JSZipInternalData;
  })._data;
  const size = internalData?.uncompressedSize;

  return typeof size === 'number' && Number.isSafeInteger(size) && size >= 0
    ? size
    : undefined;
}

function assertSafeXml(xml: string, partName: string): void {
  // OOXML does not need document type declarations. Reject them rather than
  // allowing any parser configuration to interpret external entity declarations.
  if (/<!\\s*(DOCTYPE|ENTITY)\\b/i.test(xml)) {
    throw new DocumentParserError(
      'INVALID_DOCX_PACKAGE',
      `The DOCX package contains a prohibited XML declaration in ${partName}.`,
    );
  }

  const validation = XMLValidator.validate(xml, {
    allowBooleanAttributes: false,
  });

  if (validation !== true) {
    throw new DocumentParserError(
      'INVALID_DOCX_XML',
      `The DOCX package contains malformed XML in ${partName}.`,
    );
  }
}

export class DocxPackageReader {
  private readonly maxArchiveBytes: number;
  private readonly maxEntries: number;
  private readonly maxUncompressedBytes: number;
  private readonly maxXmlPartBytes: number;

  constructor(options: DocxPackageReaderOptions = {}) {
    this.maxArchiveBytes = options.maxArchiveBytes ?? DEFAULT_MAX_ARCHIVE_BYTES;
    this.maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
    this.maxUncompressedBytes =
      options.maxUncompressedBytes ?? DEFAULT_MAX_UNCOMPRESSED_BYTES;
    this.maxXmlPartBytes = options.maxXmlPartBytes ?? DEFAULT_MAX_XML_PART_BYTES;
  }

  async read(data: Uint8Array): Promise<DocxPackage> {
    if (!(data instanceof Uint8Array) || data.byteLength === 0) {
      throw new DocumentParserError(
        'INVALID_PARSER_INPUT',
        'A non-empty DOCX byte array is required.',
      );
    }

    if (data.byteLength > this.maxArchiveBytes) {
      throw new DocumentParserError(
        'FILE_TOO_LARGE',
        `The DOCX archive exceeds the configured ${this.maxArchiveBytes}-byte limit.`,
      );
    }

    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(data, {
        checkCRC32: false,
        createFolders: false,
      });
    } catch (error) {
      throw new DocumentParserError(
        'INVALID_DOCX_PACKAGE',
        'The DOCX ZIP package could not be opened.',
        { cause: error },
      );
    }

    const entries = Object.values(zip.files).filter((entry) => !entry.dir);
    if (entries.length > this.maxEntries) {
      throw resourceLimit(
        `The DOCX package contains more than ${this.maxEntries} entries.`,
      );
    }

    // Check central-directory sizes before reading entry bytes so highly
    // compressed payloads are rejected before decompression.
    const declaredSizes = entries.map((entry) => ({
      name: entry.name,
      size: getDeclaredUncompressedSize(entry),
    }));

    const unknownSize = declaredSizes.find(({ size }) => size === undefined);
    if (unknownSize) {
      throw new DocumentParserError(
        'INVALID_DOCX_PACKAGE',
        `The DOCX package does not expose a verifiable size for ${unknownSize.name}.`,
      );
    }

    const declaredUncompressedBytes = declaredSizes.reduce(
      (total, entry) => total + (entry.size ?? 0),
      0,
    );

    if (
      !Number.isSafeInteger(declaredUncompressedBytes) ||
      declaredUncompressedBytes > this.maxUncompressedBytes
    ) {
      throw resourceLimit(
        `The DOCX package exceeds the configured ${this.maxUncompressedBytes}-byte uncompressed limit.`,
      );
    }

    const entryNames = entries.map((entry) => entry.name);
    for (const requiredPart of REQUIRED_PARTS) {
      if (!zip.file(requiredPart)) {
        throw new DocumentParserError(
          'INVALID_DOCX_PACKAGE',
          `The DOCX package is missing required part ${requiredPart}.`,
        );
      }
    }

    const parser = new XMLParser({
      ignoreAttributes: false,
      processEntities: false,
      allowBooleanAttributes: false,
      maxNestedTags: 100,
      trimValues: false,
    });

    const parts = new Map<string, string>();
    for (const entry of entries) {
      if (!isXmlPart(entry.name)) {
        continue;
      }

      const declaredSize = getDeclaredUncompressedSize(entry);
      if (
        declaredSize === undefined ||
        declaredSize > this.maxXmlPartBytes
      ) {
        throw resourceLimit(
          `The DOCX XML part ${entry.name} exceeds the configured per-part limit or has unverifiable size metadata.`,
        );
      }

      let xml: string;
      try {
        const bytes = await entry.async('uint8array');
        if (bytes.byteLength > this.maxXmlPartBytes) {
          throw resourceLimit(
            `The DOCX XML part ${entry.name} exceeds the configured per-part limit.`,
          );
        }
        xml = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch (error) {
        if (error instanceof DocumentParserError) throw error;
        throw new DocumentParserError(
          'INVALID_DOCX_XML',
          `The DOCX XML part ${entry.name} could not be decoded.`,
          { cause: error },
        );
      }

      assertSafeXml(xml, entry.name);
      try {
        parser.parse(xml);
      } catch (error) {
        throw new DocumentParserError(
          'INVALID_DOCX_XML',
          `The DOCX XML part ${entry.name} could not be parsed.`,
          { cause: error },
        );
      }
      parts.set(entry.name, xml);
    }

    return {
      contentTypesXml: parts.get('[Content_Types].xml')!,
      documentXml: parts.get('word/document.xml')!,
      optionalParts: new Map(
        [...parts.entries()].filter(
          ([name]) => !REQUIRED_PARTS.includes(name as (typeof REQUIRED_PARTS)[number]),
        ),
      ),
      entryNames,
    };
  }
}
