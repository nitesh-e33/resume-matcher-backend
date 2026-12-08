import { JobDescription } from '../entities/job-description.entity';

export class JobDescriptionResponseDto {
  id: string;
  title: string;
  rawText: string;
  companyName: string | null;
  location: string | null;
  workMode: string | null;
  employmentType: string | null;
  experienceLevel: string | null;
  salaryRange: string | null;
  isOpen: boolean;
  createdAt: Date;
  updatedAt: Date;
  recruiterId?: string;
  recruiterName?: string;

  constructor(jd: JobDescription) {
    this.id = jd.id;
    this.title = jd.title;
    this.rawText = jd.rawText;
    this.companyName = jd.companyName ?? null;
    this.location = jd.location ?? null;
    this.workMode = jd.workMode ?? null;
    this.employmentType = jd.employmentType ?? null;
    this.experienceLevel = jd.experienceLevel ?? null;
    this.salaryRange = jd.salaryRange ?? null;
    this.isOpen = jd.isOpen ?? true;
    this.createdAt = jd.createdAt;
    this.updatedAt = jd.updatedAt;
    if (jd.recruiter) {
      this.recruiterId = jd.recruiter.id;
      this.recruiterName = jd.recruiter.fullName;
    }
  }
}
