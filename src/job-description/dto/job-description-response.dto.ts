export class JobDescriptionResponseDto {
  id: string;
  title: string;
  rawText: string;
  companyName: string | null;
  createdAt: Date;
  updatedAt: Date;
  recruiterId?: string;
  recruiterName?: string;

  constructor(
    id: string,
    title: string,
    rawText: string,
    companyName: string | null,
    createdAt: Date,
    updatedAt: Date,
    recruiter?: { id: string; fullName: string },
  ) {
    this.id = id;
    this.title = title;
    this.rawText = rawText;
    this.companyName = companyName;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    if (recruiter) {
      this.recruiterId = recruiter.id;
      this.recruiterName = recruiter.fullName;
    }
  }
}
