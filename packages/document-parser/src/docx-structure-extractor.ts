import { XMLParser } from 'fast-xml-parser';
import type { DocxPackage } from './docx-package-reader.js';

type XmlNode = Record<string, unknown>;
type Relationship = {
  readonly id: string;
  readonly target: string;
  readonly targetMode?: string;
};
export interface DocxRun {
  readonly text: string;
  readonly styleId?: string;
}
export interface DocxHyperlink {
  readonly relationshipId?: string;
  readonly anchor?: string;
  readonly target?: string;
  readonly targetMode?: string;
  readonly text: string;
}
export interface DocxNumbering {
  readonly numId: string;
  readonly level: number;
  readonly format?: string;
  readonly levelText?: string;
}
export interface DocxParagraphStructure {
  readonly type: 'paragraph';
  readonly id: string;
  readonly sourcePart: string;
  readonly sourceElement: string;
  readonly readingOrder: number;
  readonly text: string;
  readonly kind: 'heading' | 'paragraph' | 'list-item';
  readonly styleId?: string;
  readonly styleName?: string;
  readonly numbering?: DocxNumbering;
  readonly runs: readonly DocxRun[];
  readonly hyperlinks: readonly DocxHyperlink[];
}
export interface DocxTableCell {
  readonly sourceElement: string;
  readonly blocks: readonly DocxStructureBlock[];
}
export interface DocxTableRow {
  readonly sourceElement: string;
  readonly cells: readonly DocxTableCell[];
}
export interface DocxTableStructure {
  readonly type: 'table';
  readonly id: string;
  readonly sourcePart: string;
  readonly sourceElement: string;
  readonly readingOrder: number;
  readonly rows: readonly DocxTableRow[];
}
export type DocxStructureBlock = DocxParagraphStructure | DocxTableStructure;
export interface DocxStructure {
  readonly sourcePart: 'word/document.xml';
  readonly blocks: readonly DocxStructureBlock[];
  readonly relationships: readonly Relationship[];
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: false,
});

function record(value: unknown): XmlNode {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as XmlNode)
    : {};
}

function children(node: unknown, key: string): XmlNode[] {
  const value = record(node)[key];
  if (value === undefined || value === null) return [];
  return (Array.isArray(value) ? value : [value]).map(record);
}

function attribute(node: unknown, name: string): string | undefined {
  const value = record(node)[`@_${name}`];
  return typeof value === 'string' ? value : undefined;
}

function scalarText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

function collectText(value: unknown): string {
  if (Array.isArray(value)) return value.map(collectText).join('');
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  const node = record(value);
  let result = '';
  for (const [key, child] of Object.entries(node)) {
    if (key === 't' || key === 'delText' || key === 'instrText' || key === '#text') {
      result += collectText(child);
    } else if (key === 'tab') {
      result += '\\t';
    } else if (key === 'br' || key === 'cr') {
      result += '\\n';
    } else if (!key.startsWith('@_')) {
      result += collectText(child);
    }
  }
  return result;
}

function collectRunNodes(value: unknown, output: XmlNode[] = []): XmlNode[] {
  if (Array.isArray(value)) {
    for (const item of value) collectRunNodes(item, output);
  } else if (value !== null && typeof value === 'object') {
    const node = record(value);
    for (const [key, child] of Object.entries(node)) {
      if (key === 'r') {
        for (const run of Array.isArray(child) ? child : [child]) output.push(record(run));
      } else if (!key.startsWith('@_')) {
        collectRunNodes(child, output);
      }
    }
  }
  return output;
}

function readRelationships(xml: string | undefined): Relationship[] {
  if (!xml) return [];
  const root = record(parser.parse(xml));
  return children(root.Relationships, 'Relationship').flatMap((item) => {
    const id = attribute(item, 'Id');
    const target = attribute(item, 'Target');
    if (!id || !target) return [];
    const targetMode = attribute(item, 'TargetMode');
    return [{ id, target, ...(targetMode ? { targetMode } : {}) }];
  });
}

function readStyles(xml: string | undefined): Map<string, { name?: string; heading: boolean }> {
  const result = new Map<string, { name?: string; heading: boolean }>();
  if (!xml) return result;
  const root = record(parser.parse(xml));
  for (const style of children(root.styles, 'style')) {
    const id = attribute(style, 'styleId');
    if (!id) continue;
    const name = attribute(children(style, 'name')[0], 'val');
    const outline = attribute(children(children(style, 'pPr')[0], 'outlineLvl')[0], 'val');
    const heading =
      /^heading\\s*\\d+$/i.test(id) ||
      /^heading\\s*\\d+$/i.test(name ?? '') ||
      (outline !== undefined && Number(outline) >= 0 && Number(outline) <= 8);
    result.set(id, { ...(name ? { name } : {}), heading });
  }
  return result;
}

function readNumbering(xml: string | undefined): Map<string, Map<number, { format?: string; levelText?: string }>> {
  const result = new Map<string, Map<number, { format?: string; levelText?: string }>>();
  if (!xml) return result;
  const root = record(parser.parse(xml));
  const abstractLevels = new Map<string, Map<number, { format?: string; levelText?: string }>>();
  for (const abstractNum of children(root.numbering, 'abstractNum')) {
    const abstractId = attribute(abstractNum, 'abstractNumId');
    if (!abstractId) continue;
    const levels = new Map<number, { format?: string; levelText?: string }>();
    for (const level of children(abstractNum, 'lvl')) {
      const index = Number(attribute(level, 'ilvl') ?? 0);
      const format = attribute(children(level, 'numFmt')[0], 'val');
      const levelText = attribute(children(level, 'lvlText')[0], 'val');
      levels.set(index, {
        ...(format ? { format } : {}),
        ...(levelText ? { levelText } : {}),
      });
    }
    abstractLevels.set(abstractId, levels);
  }
  for (const num of children(root.numbering, 'num')) {
    const numId = attribute(num, 'numId');
    const abstractId = attribute(children(num, 'abstractNumId')[0], 'val');
    const levels = abstractId ? abstractLevels.get(abstractId) : undefined;
    if (numId && levels) result.set(numId, levels);
  }
  return result;
}

function readNumberingForParagraph(
  paragraph: XmlNode,
  numbering: Map<string, Map<number, { format?: string; levelText?: string }>>,
): DocxNumbering | undefined {
  const properties = children(paragraph, 'pPr')[0];
  const numProperties = children(properties, 'numPr')[0];
  if (!numProperties) return undefined;
  const numId = attribute(children(numProperties, 'numId')[0], 'val');
  if (!numId || numId === '0') return undefined;
  const level = Number(attribute(children(numProperties, 'ilvl')[0], 'val') ?? 0);
  const definition = numbering.get(numId)?.get(level);
  return {
    numId,
    level,
    ...(definition?.format ? { format: definition.format } : {}),
    ...(definition?.levelText ? { levelText: definition.levelText } : {}),
  };
}

export class DocxStructureExtractor {
  extract(docx: DocxPackage): DocxStructure {
    const root = record(parser.parse(docx.documentXml));
    const body = children(root.document, 'body')[0];
    if (!body) return { sourcePart: 'word/document.xml', blocks: [], relationships: [] };

    const styles = readStyles(docx.optionalParts.get('word/styles.xml'));
    const numbering = readNumbering(docx.optionalParts.get('word/numbering.xml'));
    const relationships = readRelationships(
      docx.optionalParts.get('word/_rels/document.xml.rels'),
    );
    const relationshipById = new Map(relationships.map((item) => [item.id, item]));
    let readingOrder = 0;
    let paragraphId = 0;
    let tableId = 0;

    const paragraph = (node: XmlNode, sourceElement: string): DocxParagraphStructure => {
      readingOrder += 1;
      paragraphId += 1;
      const properties = children(node, 'pPr')[0];
      const styleId = attribute(children(properties, 'pStyle')[0], 'val');
      const style = styleId ? styles.get(styleId) : undefined;
      const list = readNumberingForParagraph(node, numbering);
      const runs = collectRunNodes(node).map((run) => {
        const runStyle = attribute(children(children(run, 'rPr')[0], 'rStyle')[0], 'val');
        return {
          text: collectText(children(run, 't').length ? { t: children(run, 't') } : run),
          ...(runStyle ? { styleId: runStyle } : {}),
        };
      });
      const hyperlinks: DocxHyperlink[] = children(node, 'hyperlink').map((link) => {
        const relationshipId = attribute(link, 'id');
        const anchor = attribute(link, 'anchor');
        const relationship = relationshipId ? relationshipById.get(relationshipId) : undefined;
        return {
          ...(relationshipId ? { relationshipId } : {}),
          ...(anchor ? { anchor } : {}),
          ...(relationship ? { target: relationship.target } : {}),
          ...(relationship?.targetMode ? { targetMode: relationship.targetMode } : {}),
          text: collectText(link),
        };
      });
      const text = collectText(node);
      const kind = list ? 'list-item' : style?.heading ? 'heading' : 'paragraph';
      return {
        type: 'paragraph',
        id: `docx-p-${paragraphId}`,
        sourcePart: 'word/document.xml',
        sourceElement,
        readingOrder,
        text,
        kind,
        ...(styleId ? { styleId } : {}),
        ...(style?.name ? { styleName: style.name } : {}),
        ...(list ? { numbering: list } : {}),
        runs,
        hyperlinks,
      };
    };

    const table = (node: XmlNode, sourceElement: string): DocxTableStructure => {
      readingOrder += 1;
      tableId += 1;
      const currentTableId = tableId;
      const rows = children(node, 'tr').map((row, rowIndex) => ({
        sourceElement: `${sourceElement}/tr[${rowIndex + 1}]`,
        cells: children(row, 'tc').map((cell, cellIndex) => {
          const cellPath = `${sourceElement}/tr[${rowIndex + 1}]/tc[${cellIndex + 1}]`;
          const blocks: DocxStructureBlock[] = [];
          let paragraphIndex = 0;
          let nestedTableIndex = 0;
          for (const [key, value] of Object.entries(cell)) {
            if (key === 'p') {
              for (const item of Array.isArray(value) ? value : [value]) {
                paragraphIndex += 1;
                blocks.push(paragraph(record(item), `${cellPath}/p[${paragraphIndex}]`));
              }
            } else if (key === 'tbl') {
              for (const item of Array.isArray(value) ? value : [value]) {
                nestedTableIndex += 1;
                blocks.push(table(record(item), `${cellPath}/tbl[${nestedTableIndex}]`));
              }
            }
          }
          return { sourceElement: cellPath, blocks };
        }),
      }));
      return {
        type: 'table',
        id: `docx-t-${currentTableId}`,
        sourcePart: 'word/document.xml',
        sourceElement,
        readingOrder,
        rows,
      };
    };

    const blocks: DocxStructureBlock[] = [];
    let bodyParagraphIndex = 0;
    let bodyTableIndex = 0;
    for (const [key, value] of Object.entries(body)) {
      if (key === 'p') {
        for (const item of Array.isArray(value) ? value : [value]) {
          bodyParagraphIndex += 1;
          blocks.push(paragraph(record(item), `/document/body/p[${bodyParagraphIndex}]`));
        }
      } else if (key === 'tbl') {
        for (const item of Array.isArray(value) ? value : [value]) {
          bodyTableIndex += 1;
          blocks.push(table(record(item), `/document/body/tbl[${bodyTableIndex}]`));
        }
      }
    }

    return { sourcePart: 'word/document.xml', blocks, relationships };
  }
}
