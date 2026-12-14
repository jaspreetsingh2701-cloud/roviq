import type {
  DocxParagraphStructure,
  DocxStructure,
  DocxStructureBlock,
  DocxTableStructure,
} from './docx-structure-extractor.js';

export type DocxSemanticKind = 'heading' | 'paragraph' | 'list-item' | 'table';

export interface DocxSemanticParagraph {
  readonly type: 'paragraph';
  readonly semanticKind: Exclude<DocxSemanticKind, 'table'>;
  readonly id: string;
  readonly text: string;
  readonly readingOrder: number;
  readonly sourcePart: string;
  readonly sourceElement: string;
  readonly styleId?: string;
  readonly styleName?: string;
  readonly numbering?: DocxParagraphStructure['numbering'];
  readonly hyperlinks: DocxParagraphStructure['hyperlinks'];
}

export interface DocxSemanticTableCell {
  readonly sourceElement: string;
  readonly blocks: readonly DocxSemanticBlock[];
}

export interface DocxSemanticTableRow {
  readonly sourceElement: string;
  readonly cells: readonly DocxSemanticTableCell[];
}

export interface DocxSemanticTable {
  readonly type: 'table';
  readonly semanticKind: 'table';
  readonly id: string;
  readonly readingOrder: number;
  readonly sourcePart: string;
  readonly sourceElement: string;
  readonly rows: readonly DocxSemanticTableRow[];
}

export type DocxSemanticBlock = DocxSemanticParagraph | DocxSemanticTable;

function mapParagraph(block: DocxParagraphStructure): DocxSemanticParagraph {
  return {
    type: 'paragraph',
    semanticKind: block.kind,
    id: block.id,
    text: block.text,
    readingOrder: block.readingOrder,
    sourcePart: block.sourcePart,
    sourceElement: block.sourceElement,
    ...(block.styleId ? { styleId: block.styleId } : {}),
    ...(block.styleName ? { styleName: block.styleName } : {}),
    ...(block.numbering ? { numbering: block.numbering } : {}),
    hyperlinks: block.hyperlinks,
  };
}

function mapTable(block: DocxTableStructure): DocxSemanticTable {
  return {
    type: 'table',
    semanticKind: 'table',
    id: block.id,
    readingOrder: block.readingOrder,
    sourcePart: block.sourcePart,
    sourceElement: block.sourceElement,
    rows: block.rows.map((row) => ({
      sourceElement: row.sourceElement,
      cells: row.cells.map((cell) => ({
        sourceElement: cell.sourceElement,
        blocks: cell.blocks.map(mapBlock),
      })),
    })),
  };
}

function mapBlock(block: DocxStructureBlock): DocxSemanticBlock {
  return block.type === 'paragraph' ? mapParagraph(block) : mapTable(block);
}

/**
 * Projects the source-preserving OOXML structure into semantic block kinds.
 * It does not infer page geometry or alter source order, text, or provenance.
 */
export class DocxSemanticMapper {
  map(structure: DocxStructure): readonly DocxSemanticBlock[] {
    return structure.blocks.map(mapBlock);
  }
}
