import type {
  ApplicationSource,
  InterviewMode,
  OfferStatus,
  ScorecardRecommendation,
} from '../entities/application.entity';

export class ApplicationResponseDto {
  id: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  candidateId?: string;
  candidateName?: string;
  candidateEmail?: string;
  applicationSource?: ApplicationSource;
  jobDescriptionId?: string;
  jobDescriptionTitle?: string;
  companyName?: string | null;
  resumeId?: string;
  resumeFilename?: string;
  matchResultId?: string;
  matchScore?: number;
  recruiterNotes?: string | null;
  phone?: string | null;
  noticePeriod?: string | null;
  currentCtc?: string | null;
  expectedCtc?: string | null;
  portfolioUrl?: string | null;
  interviewScheduledAt?: Date | null;
  interviewDurationMinutes?: number | null;
  interviewMode?: InterviewMode | null;
  interviewMeetingLink?: string | null;
  interviewerName?: string | null;
  interviewInstructions?: string | null;
  scorecardTechnical?: number | null;
  scorecardCommunication?: number | null;
  scorecardProblemSolving?: number | null;
  scorecardCultureFit?: number | null;
  scorecardRecommendation?: ScorecardRecommendation | null;
  scorecardNotes?: string | null;
  offerStatus?: OfferStatus | null;
  offeredCtc?: string | null;
  joiningDate?: string | null;
  offerNotes?: string | null;

  constructor(data: {
    id: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    candidate?: { id: string; fullName: string; email?: string } | null;
    externalCandidateName?: string | null;
    externalCandidateEmail?: string | null;
    applicationSource?: ApplicationSource;
    jobDescription?: { id: string; title: string; companyName: string | null };
    resume?: { id: string; originalFilename: string };
    matchResult?: { id?: string; score: number } | null;
    recruiterNotes?: string | null;
    includeCandidateEmail?: boolean;
    phone?: string | null;
    noticePeriod?: string | null;
    currentCtc?: string | null;
    expectedCtc?: string | null;
    portfolioUrl?: string | null;
    interviewScheduledAt?: Date | null;
    interviewDurationMinutes?: number | null;
    interviewMode?: InterviewMode | null;
    interviewMeetingLink?: string | null;
    interviewerName?: string | null;
    interviewInstructions?: string | null;
    scorecardTechnical?: number | null;
    scorecardCommunication?: number | null;
    scorecardProblemSolving?: number | null;
    scorecardCultureFit?: number | null;
    scorecardRecommendation?: ScorecardRecommendation | null;
    scorecardNotes?: string | null;
    offerStatus?: OfferStatus | null;
    offeredCtc?: string | null;
    joiningDate?: string | null;
    offerNotes?: string | null;
  }) {
    this.id = data.id;
    this.status = data.status;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    if (data.candidate) {
      this.candidateId = data.candidate.id;
      this.candidateName = data.candidate.fullName;
      if (data.includeCandidateEmail && data.candidate.email) {
        this.candidateEmail = data.candidate.email;
      }
    } else if (data.externalCandidateName) {
      this.candidateName = data.externalCandidateName;
      if (data.includeCandidateEmail && data.externalCandidateEmail) {
        this.candidateEmail = data.externalCandidateEmail;
      }
    }
    if (data.applicationSource) {
      this.applicationSource = data.applicationSource;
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
      if (data.matchResult.id) {
        this.matchResultId = data.matchResult.id;
      }
      this.matchScore = data.matchResult.score;
    }
    if (data.recruiterNotes !== undefined) {
      this.recruiterNotes = data.recruiterNotes;
    }
    if (data.phone !== undefined) this.phone = data.phone;
    if (data.noticePeriod !== undefined) this.noticePeriod = data.noticePeriod;
    if (data.currentCtc !== undefined) this.currentCtc = data.currentCtc;
    if (data.expectedCtc !== undefined) this.expectedCtc = data.expectedCtc;
    if (data.portfolioUrl !== undefined) this.portfolioUrl = data.portfolioUrl;
    if (data.interviewScheduledAt !== undefined)
      this.interviewScheduledAt = data.interviewScheduledAt;
    if (data.interviewDurationMinutes !== undefined)
      this.interviewDurationMinutes = data.interviewDurationMinutes;
    if (data.interviewMode !== undefined)
      this.interviewMode = data.interviewMode;
    if (data.interviewMeetingLink !== undefined)
      this.interviewMeetingLink = data.interviewMeetingLink;
    if (data.interviewerName !== undefined)
      this.interviewerName = data.interviewerName;
    if (data.interviewInstructions !== undefined)
      this.interviewInstructions = data.interviewInstructions;
    if (data.scorecardTechnical !== undefined)
      this.scorecardTechnical = data.scorecardTechnical;
    if (data.scorecardCommunication !== undefined)
      this.scorecardCommunication = data.scorecardCommunication;
    if (data.scorecardProblemSolving !== undefined)
      this.scorecardProblemSolving = data.scorecardProblemSolving;
    if (data.scorecardCultureFit !== undefined)
      this.scorecardCultureFit = data.scorecardCultureFit;
    if (data.scorecardRecommendation !== undefined)
      this.scorecardRecommendation = data.scorecardRecommendation;
    if (data.scorecardNotes !== undefined)
      this.scorecardNotes = data.scorecardNotes;
    if (data.offerStatus !== undefined) this.offerStatus = data.offerStatus;
    if (data.offeredCtc !== undefined) this.offeredCtc = data.offeredCtc;
    if (data.joiningDate !== undefined) this.joiningDate = data.joiningDate;
    if (data.offerNotes !== undefined) this.offerNotes = data.offerNotes;
  }
}
