import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application, ApplicationStatus } from './entities/application.entity';
import { CreateApplicationDto } from './dto/create-application.dto';
import { CreateManualApplicationDto } from './dto/create-manual-application.dto';
import { ScheduleInterviewDto } from './dto/schedule-interview.dto';
import { UpdateScorecardDto } from './dto/update-scorecard.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { User } from '../user/entities/user.entity';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { Resume } from '../resume/entities/resume.entity';
import { NotificationService } from '../notification/notification.service';
import { MatchService } from '../match/match.service';
import { MatchResult } from '../match/entities/match-result.entity';
import { ResumeService } from '../resume/resume.service';

@Injectable()
export class ApplicationService {
  constructor(
    @InjectRepository(Application)
    private applicationRepository: Repository<Application>,
    @InjectRepository(JobDescription)
    private jobDescriptionRepository: Repository<JobDescription>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private notificationService: NotificationService,
    private matchService: MatchService,
    private resumeService: ResumeService,
  ) {}

  private sanitizeHttpUrl(raw?: string | null): string | null {
    const trimmed = raw?.trim();
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new BadRequestException('URL must start with http:// or https://');
      }
      return parsed.toString();
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException('Please enter a valid URL starting with https://');
    }
  }

  private cleanOptional(value?: string | null): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  async apply(
    dto: CreateApplicationDto,
    candidateId: string,
  ): Promise<Application> {
    const existing = await this.applicationRepository.findOne({
      where: {
        candidate: { id: candidateId },
        jobDescription: { id: dto.jobDescriptionId },
      },
    });
    if (existing) {
      throw new ConflictException(
        'You have already applied to this job description',
      );
    }

    const jobDescription = await this.jobDescriptionRepository.findOne({
      where: { id: dto.jobDescriptionId },
      relations: { recruiter: true },
    });
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }

    const candidate = await this.userRepository.findOne({
      where: { id: candidateId },
    });

    const application = this.applicationRepository.create({
      candidate: { id: candidateId } as User,
      jobDescription: { id: dto.jobDescriptionId } as JobDescription,
      resume: { id: dto.resumeId } as Resume,
      matchResult: dto.matchResultId ? { id: dto.matchResultId } : null,
      status: ApplicationStatus.APPLIED,
      phone: this.cleanOptional(dto.phone),
      noticePeriod: this.cleanOptional(dto.noticePeriod),
      currentCtc: this.cleanOptional(dto.currentCtc),
      expectedCtc: this.cleanOptional(dto.expectedCtc),
      portfolioUrl: this.sanitizeHttpUrl(dto.portfolioUrl),
    });

    const saved = await this.applicationRepository.save(application);

    if (jobDescription.recruiter?.id) {
      await this.notificationService.createForUser(
        jobDescription.recruiter.id,
        {
          title: 'New Application Received',
          message: `${candidate?.fullName ?? 'A candidate'} applied for ${jobDescription.title}`,
          type: 'application_received',
          link: `/job-descriptions/${jobDescription.id}/applicants`,
        },
      );
    }

    return saved;
  }

  async addManualApplicant(
    dto: CreateManualApplicationDto,
    recruiterId: string,
  ): Promise<Application> {
    const jobDescription = await this.jobDescriptionRepository.findOne({
      where: { id: dto.jobDescriptionId },
      relations: { recruiter: true },
    });
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    if (jobDescription.recruiter.id !== recruiterId) {
      throw new ForbiddenException('You do not own this job description');
    }

    const resume = await this.resumeService.findOne(dto.resumeId);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    const isOwnUpload = resume.uploadedBy.id === recruiterId;
    if (!isOwnUpload) {
      const canAccess = await this.resumeService.canRecruiterAccessResume(
        resume.id,
        recruiterId,
      );
      if (!canAccess) {
        throw new ForbiddenException('You do not have access to this resume');
      }
    }

    const existing = await this.applicationRepository.findOne({
      where: {
        jobDescription: { id: dto.jobDescriptionId },
        resume: { id: dto.resumeId },
      },
    });
    if (existing) {
      throw new ConflictException(
        'This resume is already added to this job pipeline',
      );
    }

    const application = this.applicationRepository.create({
      candidate: null,
      externalCandidateName: dto.candidateName.trim(),
      externalCandidateEmail: this.cleanOptional(
        dto.candidateEmail?.toLowerCase(),
      ),
      source: dto.source ?? 'recruiter_added',
      jobDescription,
      resume,
      matchResult: dto.matchResultId
        ? ({ id: dto.matchResultId } as MatchResult)
        : null,
      status: ApplicationStatus.APPLIED,
      recruiterNotes: this.cleanOptional(dto.notes),
      phone: this.cleanOptional(dto.phone),
      noticePeriod: this.cleanOptional(dto.noticePeriod),
      currentCtc: this.cleanOptional(dto.currentCtc),
      expectedCtc: this.cleanOptional(dto.expectedCtc),
      portfolioUrl: this.sanitizeHttpUrl(dto.portfolioUrl),
    });

    const saved = await this.applicationRepository.save(application);
    return (await this.findOne(saved.id)) ?? saved;
  }

  // Candidate: apne saare applications
  async findAllByCandidate(candidateId: string): Promise<Application[]> {
    return this.applicationRepository.find({
      where: { candidate: { id: candidateId } },
      relations: {
        jobDescription: true,
        resume: true,
        matchResult: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  // Recruiter: ek specific JD ke saare applicants
  async findAllByJobDescription(
    jobDescriptionId: string,
    recruiterId: string,
  ): Promise<Application[]> {
    const applications = await this.applicationRepository.find({
      where: { jobDescription: { id: jobDescriptionId } },
      relations: {
        candidate: true,
        jobDescription: { recruiter: true },
        resume: true,
        matchResult: true,
      },
      order: { createdAt: 'DESC' },
    });

    if (
      applications.length > 0 &&
      applications[0].jobDescription.recruiter.id !== recruiterId
    ) {
      throw new ForbiddenException('You do not own this job description');
    }

    return applications;
  }

  async findOne(id: string): Promise<Application | null> {
    return this.applicationRepository.findOne({
      where: { id },
      relations: {
        candidate: true,
        jobDescription: { recruiter: true },
        resume: true,
        matchResult: true,
      },
    });
  }

  private async loadOwnedByRecruiter(
    id: string,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.findOne(id);
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    if (application.jobDescription.recruiter.id !== recruiterId) {
      throw new ForbiddenException('You do not own this job description');
    }
    return application;
  }

  async updateStatus(
    id: string,
    status: ApplicationStatus,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);
    application.status = status;
    const saved = await this.applicationRepository.save(application);

    if (application.candidate?.id) {
      await this.notificationService.createForUser(application.candidate.id, {
        title: 'Application Status Updated',
        message: `Your application for ${application.jobDescription.title} is now "${status}".`,
        type: 'status_updated',
        link: '/applications',
      });
    }

    return saved;
  }

  async updateNotes(
    id: string,
    notes: string,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);
    application.recruiterNotes = notes;
    return this.applicationRepository.save(application);
  }

  async matchApplication(
    id: string,
    recruiterId: string,
  ): Promise<MatchResult> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);
    if (!application.resume) {
      throw new NotFoundException('Resume not found for this application');
    }

    const matchResult = await this.matchService.runMatch(
      application.resume,
      application.jobDescription,
    );

    application.matchResult = matchResult;
    await this.applicationRepository.save(application);

    return matchResult;
  }

  async scheduleInterview(
    id: string,
    dto: ScheduleInterviewDto,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);

    const scheduledDate = new Date(dto.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      throw new BadRequestException('Invalid interview date/time');
    }

    const meetingLink = this.sanitizeHttpUrl(dto.meetingLink);

    application.interviewScheduledAt = scheduledDate;
    application.interviewDurationMinutes = dto.durationMinutes;
    application.interviewMode = dto.mode;
    application.interviewMeetingLink = meetingLink;
    application.interviewerName = this.cleanOptional(dto.interviewerName);
    application.interviewInstructions = this.cleanOptional(dto.instructions);

    const shouldMoveStage = dto.moveToInterviewStage !== false;
    if (
      shouldMoveStage &&
      (application.status === ApplicationStatus.APPLIED ||
        application.status === ApplicationStatus.SHORTLISTED)
    ) {
      application.status = ApplicationStatus.INTERVIEW;
    }

    const saved = await this.applicationRepository.save(application);

    if (application.candidate?.id) {
      const modeLabel =
        dto.mode === 'video'
          ? 'Video Call'
          : dto.mode === 'phone'
            ? 'Phone Call'
            : 'In-person';
      const formattedTime = scheduledDate.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      });
      await this.notificationService.createForUser(application.candidate.id, {
        title: 'Interview Scheduled',
        message: `Your ${modeLabel} interview for ${application.jobDescription.title} is scheduled for ${formattedTime} IST.`,
        type: 'interview_scheduled',
        link: '/applications',
      });
    }

    return saved;
  }

  async cancelInterview(id: string, recruiterId: string): Promise<Application> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);
    application.interviewScheduledAt = null;
    application.interviewDurationMinutes = null;
    application.interviewMode = null;
    application.interviewMeetingLink = null;
    application.interviewerName = null;
    application.interviewInstructions = null;

    const saved = await this.applicationRepository.save(application);

    if (application.candidate?.id) {
      await this.notificationService.createForUser(application.candidate.id, {
        title: 'Interview Update',
        message: `Your scheduled interview for ${application.jobDescription.title} has been cancelled. Our team will reach out with updates.`,
        type: 'interview_cancelled',
        link: '/applications',
      });
    }

    return saved;
  }

  async updateScorecard(
    id: string,
    dto: UpdateScorecardDto,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);
    application.scorecardTechnical = dto.technical ?? null;
    application.scorecardCommunication = dto.communication ?? null;
    application.scorecardProblemSolving = dto.problemSolving ?? null;
    application.scorecardCultureFit = dto.cultureFit ?? null;
    application.scorecardRecommendation = dto.recommendation ?? null;
    application.scorecardNotes = this.cleanOptional(dto.notes);
    return this.applicationRepository.save(application);
  }

  async updateOffer(
    id: string,
    dto: UpdateOfferDto,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.loadOwnedByRecruiter(id, recruiterId);
    const prevOfferStatus = application.offerStatus;

    application.offerStatus = dto.offerStatus ?? null;
    application.offeredCtc = this.cleanOptional(dto.offeredCtc);
    application.joiningDate = this.cleanOptional(dto.joiningDate);
    application.offerNotes = this.cleanOptional(dto.offerNotes);

    if (
      dto.moveToHiredStage &&
      (dto.offerStatus === 'accepted' || dto.offerStatus === 'sent')
    ) {
      application.status = ApplicationStatus.HIRED;
    }

    const saved = await this.applicationRepository.save(application);

    if (
      application.candidate?.id &&
      dto.offerStatus &&
      dto.offerStatus !== prevOfferStatus &&
      dto.offerStatus !== 'draft'
    ) {
      const title =
        dto.offerStatus === 'sent'
          ? 'Job Offer Extended'
          : dto.offerStatus === 'accepted'
            ? 'Offer Accepted'
            : 'Offer Update';
      const message =
        dto.offerStatus === 'sent'
          ? `Congratulations! An offer has been extended for ${application.jobDescription.title}. View details in My Applications.`
          : dto.offerStatus === 'accepted'
            ? `Your offer acceptance for ${application.jobDescription.title} has been recorded.`
            : `Your offer status for ${application.jobDescription.title} has been updated to "${dto.offerStatus}".`;
      await this.notificationService.createForUser(application.candidate.id, {
        title,
        message,
        type: 'offer_updated',
        link: '/applications',
      });
    }

    return saved;
  }

  async withdraw(id: string, candidateId: string): Promise<void> {
    const application = await this.findOne(id);
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    if (!application.candidate || application.candidate.id !== candidateId) {
      throw new ForbiddenException('You do not own this application');
    }
    await this.applicationRepository.remove(application);
  }
}
