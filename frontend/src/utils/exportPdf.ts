import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ExportPdfOptions {
  container: HTMLElement;
  filename: string;
  blockSelector?: string;
}

const PAGE_MARGIN = 12;
const BLOCK_GAP = 5;

async function captureBlock(block: HTMLElement) {
  return html2canvas(block, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });
}

function addCanvasSlice(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  widthMm: number,
  heightMm: number
) {
  const imgData = canvas.toDataURL('image/png');
  pdf.addImage(imgData, 'PNG', x, y, widthMm, heightMm, undefined, 'FAST');
}

/**
 * 将超高 canvas 按页高切片写入 PDF，仅在单个模块内部切片，避免跨模块截断
 */
function addTallCanvasToPdf(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  contentWidthMm: number,
  maxPageContentHeightMm: number,
  startY: number,
  pageHeight: number
): number {
  const totalHeightMm = (canvas.height * contentWidthMm) / canvas.width;
  const pxPerMm = canvas.height / totalHeightMm;
  const sliceHeightPx = maxPageContentHeightMm * pxPerMm;

  let offsetY = 0;
  let currentY = startY;
  let isFirstSlice = true;

  while (offsetY < canvas.height) {
    const sliceCanvas = document.createElement('canvas');
    const sliceH = Math.min(sliceHeightPx, canvas.height - offsetY);
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceH;

    const ctx = sliceCanvas.getContext('2d');
    if (!ctx) break;

    ctx.drawImage(canvas, 0, offsetY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);

    const sliceHeightMm = (sliceH * contentWidthMm) / canvas.width;

    if (!isFirstSlice) {
      pdf.addPage();
      currentY = PAGE_MARGIN;
    } else if (currentY + sliceHeightMm > pageHeight - PAGE_MARGIN) {
      pdf.addPage();
      currentY = PAGE_MARGIN;
      isFirstSlice = false;
    }

    addCanvasSlice(pdf, sliceCanvas, PAGE_MARGIN, currentY, contentWidthMm, sliceHeightMm);
    currentY += sliceHeightMm + BLOCK_GAP;
    offsetY += sliceH;
    isFirstSlice = false;

    if (offsetY < canvas.height) {
      pdf.addPage();
      currentY = PAGE_MARGIN;
    }
  }

  return currentY;
}

export async function exportElementToPdf({
  container,
  filename,
  blockSelector = '[data-pdf-block]',
}: ExportPdfOptions) {
  const blocks = Array.from(container.querySelectorAll<HTMLElement>(blockSelector));

  if (blocks.length === 0) {
    throw new Error('未找到可导出的内容块');
  }

  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;
  const maxContentHeight = pageHeight - PAGE_MARGIN * 2;

  let currentY = PAGE_MARGIN;
  let isFirstBlock = true;

  for (const block of blocks) {
    const canvas = await captureBlock(block);
    const blockHeightMm = (canvas.height * contentWidth) / canvas.width;

    // 当前页剩余空间不足，换页（保证模块完整开始于新页）
    const remaining = pageHeight - PAGE_MARGIN - currentY;
    if (!isFirstBlock && blockHeightMm > remaining && blockHeightMm <= maxContentHeight) {
      pdf.addPage();
      currentY = PAGE_MARGIN;
    }

    if (blockHeightMm > maxContentHeight) {
      // 单个模块超高：仅在模块内部切片
      if (currentY > PAGE_MARGIN) {
        pdf.addPage();
        currentY = PAGE_MARGIN;
      }
      currentY = addTallCanvasToPdf(pdf, canvas, contentWidth, maxContentHeight, currentY, pageHeight);
    } else {
      if (currentY + blockHeightMm > pageHeight - PAGE_MARGIN) {
        pdf.addPage();
        currentY = PAGE_MARGIN;
      }
      addCanvasSlice(pdf, canvas, PAGE_MARGIN, currentY, contentWidth, blockHeightMm);
      currentY += blockHeightMm + BLOCK_GAP;
    }

    isFirstBlock = false;

    if (currentY > pageHeight - PAGE_MARGIN - 30) {
      pdf.addPage();
      currentY = PAGE_MARGIN;
    }
  }

  pdf.save(filename);
}
