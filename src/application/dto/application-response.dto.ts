export class ApplicationResponseDto {
  id: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  candidateId?: string;
  candidateName?: string;
  jobDescriptionId?: string;
  jobDescriptionTitle?: string;
  companyName?: string | null;
  resumeId?: string;
  resumeFilename?: string;
  matchScore?: number;
  recruiterNotes?: string | null;

  constructor(data: {
    id: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    candidate?: { id: string; fullName: string };
    jobDescription?: { id: string; title: string; companyName: string | null };
    resume?: { id: string; originalFilename: string };
    matchResult?: { score: number } | null;
    recruiterNotes?: string | null;
  }) {
    this.id = data.id;
    this.status = data.status;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    if (data.candidate) {
      this.candidateId = data.candidate.id;
      this.candidateName = data.candidate.fullName;
    }
    if (data.jobDescription) {
      this.jobDescriptionId = data.jobDescription.id;
      this.jobDescriptionTitle = data.jobDescription.title;
      this.companyName = data.jobDescription.companyName;
    }
    if (data.resume) {
      this.resumeId = data.resume.id;
      this.resumeFilename = data.resume.originalFilename;
    }
    if (data.matchResult) {
      this.matchScore = data.matchResult.score;
    }
    if (data.recruiterNotes !== undefined) {
      this.recruiterNotes = data.recruiterNotes;
    }
  }
}
