import type {
  DocumentBoundingBox,
  ExtractedTextBlock,
  ParserWarning,
} from './types.js';

// This version is explicit so future reconstruction changes remain reproducible.
export const TEXT_RECONSTRUCTION_STRATEGY = 'geometry-lines-v1' as const;

export interface ReconstructedLine {
  readonly id: string;
  readonly pageNumber: number;
  readonly readingOrder: number;
  readonly text: string;
  readonly sourceBlockIds: readonly string[];
  readonly bounds?: DocumentBoundingBox;
}

export interface ReconstructedPage {
  readonly pageNumber: number;
  readonly text: string;
  readonly lines: readonly ReconstructedLine[];
  // "heuristic" means geometry was usable; "uncertain" means layout evidence
  // suggests columns or insufficient coordinates, so a person should review it.
  readonly readingOrderConfidence: 'heuristic' | 'uncertain';
}

export interface PageTextReconstruction {
  readonly page: ReconstructedPage;
  readonly warning?: ParserWarning;
}

interface LineCandidate {
  blocks: ExtractedTextBlock[];
  centerY?: number;
  firstReadingOrder: number;
}

function getCenterY(block: ExtractedTextBlock): number | undefined {
  if (!block.bounds) {
    return undefined;
  }

  return block.bounds.y + block.bounds.height / 2;
}

function unionBounds(
  blocks: readonly ExtractedTextBlock[],
): DocumentBoundingBox | undefined {
  const boxes = blocks.flatMap((block) => (block.bounds ? [block.bounds] : []));

  if (boxes.length === 0) {
    return undefined;
  }

  const left = Math.min(...boxes.map((box) => box.x));
  const bottom = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const top = Math.max(...boxes.map((box) => box.y + box.height));

  return { x: left, y: bottom, width: right - left, height: top - bottom };
}

function orderFragments(blocks: readonly ExtractedTextBlock[]): ExtractedTextBlock[] {
  return [...blocks].sort((left, right) => {
    if (left.bounds && right.bounds) {
      return left.bounds.x - right.bounds.x || left.readingOrder - right.readingOrder;
    }

    if (left.bounds) return -1;
    if (right.bounds) return 1;
    return left.readingOrder - right.readingOrder;
  });
}

// Infer spaces from the physical gap between adjacent text items. This repairs
// split words such as "F" + "IRST" without concatenating separate words.
function joinFragments(blocks: readonly ExtractedTextBlock[]): string {
  const ordered = orderFragments(blocks);
  let result = '';
  let previous: ExtractedTextBlock | undefined;

  for (const block of ordered) {
    const fragment = block.text.trim();

    if (!fragment) {
      continue;
    }

    if (result.length > 0) {
      if (previous?.bounds && block.bounds) {
        const gap =
          block.bounds.x - (previous.bounds.x + previous.bounds.width);
        const spaceThreshold = Math.max(
          1.5,
          Math.min(previous.bounds.height, block.bounds.height) * 0.15,
        );

        if (gap > spaceThreshold && !/[\s]$/.test(result)) {
          result += ' ';
        }
      } else if (!/[\s]$/.test(result)) {
        result += ' ';
      }
    }

    result += fragment;
    previous = block;
  }

  return result.replace(/[ \t]+/g, ' ').trim();
}

function hasLikelyMultipleColumns(
  blocks: readonly ExtractedTextBlock[],
  pageWidth: number | undefined,
): boolean {
  if (!pageWidth || pageWidth <= 0) {
    return false;
  }

  // Wide lines (for example, a full-width heading) do not help identify columns.
  const candidates = blocks.filter(
    (block) =>
      block.bounds &&
      block.text.trim().length > 0 &&
      block.bounds.width <= pageWidth * 0.45,
  );

  if (candidates.length < 6) {
    return false;
  }

  const sorted = [...candidates].sort(
    (left, right) => left.bounds!.x - right.bounds!.x,
  );

  for (let index = 1; index < sorted.length; index += 1) {
    const left = sorted.slice(0, index);
    const right = sorted.slice(index);
    const gutter = right[0]!.bounds!.x -
      (left[left.length - 1]!.bounds!.x + left[left.length - 1]!.bounds!.width);

    if (gutter < pageWidth * 0.12 || left.length < 3 || right.length < 3) {
      continue;
    }

    const leftCenters = left.map(getCenterY).filter((value): value is number => value !== undefined);
    const rightCenters = right.map(getCenterY).filter((value): value is number => value !== undefined);

    if (leftCenters.length < 3 || rightCenters.length < 3) {
      continue;
    }

    const leftTop = Math.max(...leftCenters);
    const leftBottom = Math.min(...leftCenters);
    const rightTop = Math.max(...rightCenters);
    const rightBottom = Math.min(...rightCenters);
    const overlap = Math.min(leftTop, rightTop) - Math.max(leftBottom, rightBottom);
    const shorterSpan = Math.min(leftTop - leftBottom, rightTop - rightBottom);

    if (shorterSpan > 0 && overlap / shorterSpan >= 0.3) {
      return true;
    }
  }

  return false;
}

export function reconstructPageText(
  pageNumber: number,
  pageWidth: number | undefined,
  sourceBlocks: readonly ExtractedTextBlock[],
): PageTextReconstruction {
  const blocks = sourceBlocks.filter((block) => block.text.trim().length > 0);
  const orderedByVerticalPosition = [...blocks].sort((left, right) => {
    const leftY = getCenterY(left);
    const rightY = getCenterY(right);

    if (leftY !== undefined && rightY !== undefined) {
      return rightY - leftY || left.readingOrder - right.readingOrder;
    }

    if (leftY !== undefined) return -1;
    if (rightY !== undefined) return 1;
    return left.readingOrder - right.readingOrder;
  });

  const lineCandidates: LineCandidate[] = [];

  for (const block of orderedByVerticalPosition) {
    const centerY = getCenterY(block);
    const matchingLine =
      centerY === undefined
        ? undefined
        : lineCandidates.find((line) => {
            if (line.centerY === undefined) return false;
            const lineHeight = Math.max(
              1,
              ...line.blocks.flatMap((item) =>
                item.bounds ? [item.bounds.height] : [],
              ),
            );
            const blockHeight = block.bounds?.height ?? lineHeight;
            const tolerance = Math.max(
              2.5,
              Math.min(lineHeight, blockHeight) * 0.35,
            );

            return Math.abs(centerY - line.centerY) <= tolerance;
          });

    if (matchingLine) {
      matchingLine.blocks.push(block);
      const centers = matchingLine.blocks
        .map(getCenterY)
        .filter((value): value is number => value !== undefined);
      matchingLine.centerY =
        centers.reduce((total, value) => total + value, 0) / centers.length;
    } else {
      lineCandidates.push({
        blocks: [block],
        ...(centerY === undefined ? {} : { centerY }),
        firstReadingOrder: block.readingOrder,
      });
    }
  }

  // PDF coordinates grow upward, so descending Y gives a top-to-bottom sequence.
  lineCandidates.sort((left, right) => {
    if (left.centerY !== undefined && right.centerY !== undefined) {
      return right.centerY - left.centerY || left.firstReadingOrder - right.firstReadingOrder;
    }

    if (left.centerY !== undefined) return -1;
    if (right.centerY !== undefined) return 1;
    return left.firstReadingOrder - right.firstReadingOrder;
  });

  const lines: ReconstructedLine[] = lineCandidates.map((candidate, index) => ({
    id: `page-${pageNumber}-line-${index + 1}`,
    pageNumber,
    readingOrder: index,
    text: joinFragments(candidate.blocks),
    sourceBlockIds: orderFragments(candidate.blocks).map((block) => block.id),
    ...(unionBounds(candidate.blocks)
      ? { bounds: unionBounds(candidate.blocks) }
      : {}),
  }));

  const suspectedColumns = hasLikelyMultipleColumns(blocks, pageWidth);
  const missingGeometry = blocks.some((block) => !block.bounds);
  const uncertain = suspectedColumns || missingGeometry;
  const text = lines.map((line) => line.text).filter(Boolean).join('\n');

  return {
    page: {
      pageNumber,
      text,
      lines,
      readingOrderConfidence: uncertain ? 'uncertain' : 'heuristic',
    },
    ...(uncertain
      ? {
          warning: {
            code: 'READING_ORDER_UNCERTAIN' as const,
            message: suspectedColumns
              ? 'This page may contain multiple text columns. The reconstructed order is top-to-bottom and left-to-right; review it against the original page.'
              : 'Some text blocks have no usable coordinates. Their reconstructed position follows the observed source sequence; review this page against the original.',
            pageNumber,
          },
        }
      : {}),
  };
}
