declare module 'pdf-parse' {
  interface PdfParseResult {
    text: string;
    numpages: number;
    numrender: number;
    info: unknown;
    metadata: unknown;
    version: string | null;
  }

  function pdfParse(
    dataBuffer: Buffer,
    options?: Record<string, unknown>,
  ): Promise<PdfParseResult>;

  export default pdfParse;
}

declare module 'pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js';
declare module 'pdf-parse/lib/pdf.js/v1.10.100/build/pdf.worker.js';
