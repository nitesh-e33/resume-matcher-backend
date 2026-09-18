export class ResumeResponseDto {
  id: string;
  originalFilename: string;
  textPreview: string;

  constructor(id: string, originalFilename: string, extractedText: string) {
    this.id = id;
    this.originalFilename = originalFilename;
    this.textPreview = extractedText.substring(0, 200) + '...';
  }
}
