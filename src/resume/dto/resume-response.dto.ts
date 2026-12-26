import type { ResumeSource } from '../entities/resume.entity';

export class ResumeResponseDto {
  id: string;
  originalFilename: string;
  textPreview: string;
  createdAt: Date;
  updatedAt: Date;
  source?: ResumeSource;
  uploadedById?: string;
  uploadedByName?: string;

  constructor(
    id: string,
    originalFilename: string,
    extractedText: string,
    createdAt: Date,
    updatedAt: Date,
    uploadedBy?: { id: string; fullName: string },
    source?: ResumeSource,
  ) {
    this.id = id;
    this.originalFilename = originalFilename;
    this.textPreview = extractedText.substring(0, 200) + '...';
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    if (source) {
      this.source = source;
    }
    if (uploadedBy) {
      this.uploadedById = uploadedBy.id;
      this.uploadedByName = uploadedBy.fullName;
    }
  }
}
