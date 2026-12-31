import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application, ApplicationStatus } from './entities/application.entity';
import { CreateApplicationDto } from './dto/create-application.dto';
import { User } from '../user/entities/user.entity';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { Resume } from '../resume/entities/resume.entity';
import { NotificationService } from '../notification/notification.service';
import { MatchService } from '../match/match.service';
import { MatchResult } from '../match/entities/match-result.entity';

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
  ) {}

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

  async withdraw(id: string, candidateId: string): Promise<void> {
    const application = await this.findOne(id);
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    if (application.candidate.id !== candidateId) {
      throw new ForbiddenException('You do not own this application');
    }
    await this.applicationRepository.remove(application);
  }
}
