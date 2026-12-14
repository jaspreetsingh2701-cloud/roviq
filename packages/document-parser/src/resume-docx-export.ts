import JSZip from 'jszip';

export type ResumeTemplate = 'classic' | 'modern' | 'compact';

export interface ResumeExportInput {
  basics: {
    name: string;
    email: string;
    phone: string;
    location: string;
    links: string[];
  };
  summary: string;
  skills: string[];
  experience: Record<string, unknown>[];
  education: Record<string, unknown>[];
  certifications: Record<string, unknown>[];
  projects: Record<string, unknown>[];
  customSections: Record<string, unknown>[];
}

const SECTION_LABELS: ReadonlyArray<[keyof ResumeExportInput, string]> = [
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['projects', 'Projects'],
  ['certifications', 'Certifications'],
  ['customSections', 'Additional information'],
];

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character] ?? character);
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(', ');
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, nested]) => {
        const rendered = displayValue(nested);
        return rendered ? `${key}: ${rendered}` : '';
      })
      .filter(Boolean)
      .join('; ');
  }
  return '';
}

function paragraph(text: string, style?: string): string {
  if (!text) return '';
  const styleXml = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : '';
  return `<w:p>${styleXml}<w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function entryParagraphs(entry: Record<string, unknown>): string[] {
  const fields = Object.entries(entry)
    .map(([key, value]) => [key, displayValue(value)] as const)
    .filter(([, value]) => value.length > 0);
  if (fields.length === 0) return [];

  const titleKeys = ['role', 'position', 'degree', 'name', 'title'];
  const titleIndex = fields.findIndex(([key]) => titleKeys.includes(key.toLowerCase()));
  const title = titleIndex >= 0 ? fields[titleIndex] : undefined;
  const remaining = fields.filter((_, index) => index !== titleIndex);
  const heading = title
    ? paragraph(title[1], 'EntryTitle')
    : '';
  const details = remaining.length
    ? paragraph(remaining.map(([key, value]) => `${key.replace(/([A-Z])/g, ' $1')}: ${value}`).join(' | '), 'EntryDetail')
    : '';
  return [heading, details].filter(Boolean);
}

/**
 * Creates a standards-based, single-column DOCX. All populated resume fields
 * are emitted as text; no tables, columns, images, or floating text boxes are used.
 */
export async function createResumeDocx(
  resume: ResumeExportInput,
  template: ResumeTemplate = 'classic',
): Promise<Uint8Array> {
  const zip = new JSZip();
  const accent = template === 'modern' ? '4338CA' : template === 'compact' ? '334155' : '1F2937';
  const body: string[] = [];

  body.push(paragraph(resume.basics.name || 'Your name', 'ResumeName'));
  const contact = [resume.basics.email, resume.basics.phone, resume.basics.location]
    .filter(Boolean).join(' | ');
  if (contact) body.push(paragraph(contact, 'ContactLine'));
  if (resume.basics.links.length) body.push(paragraph(resume.basics.links.join(' | '), 'ContactLine'));

  if (resume.summary.trim()) {
    body.push(paragraph('Professional Summary', 'SectionHeading'));
    body.push(paragraph(resume.summary.trim()));
  }
  if (resume.skills.length) {
    body.push(paragraph('Skills', 'SectionHeading'));
    body.push(paragraph(resume.skills.join(' • ')));
  }

  for (const [key, label] of SECTION_LABELS) {
    const entries = resume[key] as Record<string, unknown>[];
    if (!entries.length) continue;
    body.push(paragraph(label, 'SectionHeading'));
    for (const entry of entries) body.push(...entryParagraphs(entry));
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${body.join('')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="720" w:right="900" w:bottom="720" w:left="900" w:header="360" w:footer="360" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${template === 'compact' ? '18' : '20'}"/></w:rPr><w:pPr><w:spacing w:after="${template === 'compact' ? '60' : '100'}"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="ResumeName"><w:name w:val="Resume Name"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="${accent}"/><w:sz w:val="36"/></w:rPr><w:pPr><w:spacing w:after="80"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="ContactLine"><w:name w:val="Contact Line"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="475569"/><w:sz w:val="18"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="SectionHeading"><w:name w:val="Section Heading"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="${accent}"/><w:sz w:val="22"/></w:rPr><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="60"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="EntryTitle"><w:name w:val="Entry Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/></w:rPr><w:pPr><w:keepNext/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="EntryDetail"><w:name w:val="Entry Detail"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="475569"/></w:rPr></w:style>
</w:styles>`;

  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`);
  zip.folder('_rels')!.file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);
  zip.folder('word')!.file('document.xml', documentXml);
  zip.folder('word')!.file('styles.xml', stylesXml);
  zip.folder('word')!.folder('_rels')!.file('document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`);

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
