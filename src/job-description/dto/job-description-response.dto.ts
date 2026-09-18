export class JobDescriptionResponseDto {
  id: string;
  title: string;
  rawText: string;
  createdAt: Date;

  constructor(id: string, title: string, rawText: string, createdAt: Date) {
    this.id = id;
    this.title = title;
    this.rawText = rawText;
    this.createdAt = createdAt;
  }
}
