export class ResumeResponseDto {
  id: string;
  originalFilename: string;
  textPreview: string;
  createdAt: Date;
  updatedAt: Date;
  uploadedById?: string;
  uploadedByName?: string;

  constructor(
    id: string,
    originalFilename: string,
    extractedText: string,
    createdAt: Date,
    updatedAt: Date,
    uploadedBy?: { id: string; fullName: string },
  ) {
    this.id = id;
    this.originalFilename = originalFilename;
    this.textPreview = extractedText.substring(0, 200) + '...';
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    if (uploadedBy) {
      this.uploadedById = uploadedBy.id;
      this.uploadedByName = uploadedBy.fullName;
    }
  }
}
