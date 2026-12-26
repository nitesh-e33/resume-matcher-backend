import type { AuthenticityAnalysis } from '../../ai/ai.service';

export class MatchResponseDto {
  id: string;
  score: number;
  strengths: string[];
  gaps: string[];
  summary: string;
  authenticity?: AuthenticityAnalysis;
  resumeId?: string;
  resumeFilename?: string;
  jobDescriptionId?: string;
  jobDescriptionTitle?: string;

  constructor(
    id: string,
    score: number,
    reasoning: {
      strengths: string[];
      gaps: string[];
      summary: string;
      authenticity?: AuthenticityAnalysis;
    },
    resume?: { id: string; originalFilename: string },
    jobDescription?: { id: string; title: string },
  ) {
    this.id = id;
    this.score = score;
    this.strengths = reasoning.strengths;
    this.gaps = reasoning.gaps;
    this.summary = reasoning.summary;
    if (reasoning.authenticity) {
      this.authenticity = reasoning.authenticity;
    }
    if (resume) {
      this.resumeId = resume.id;
      this.resumeFilename = resume.originalFilename;
    }
    if (jobDescription) {
      this.jobDescriptionId = jobDescription.id;
      this.jobDescriptionTitle = jobDescription.title;
    }
  }
}
