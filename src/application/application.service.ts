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

@Injectable()
export class ApplicationService {
  constructor(
    @InjectRepository(Application)
    private applicationRepository: Repository<Application>,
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

    const application = this.applicationRepository.create({
      candidate: { id: candidateId } as User,
      jobDescription: { id: dto.jobDescriptionId } as JobDescription,
      resume: { id: dto.resumeId } as Resume,
      matchResult: dto.matchResultId ? { id: dto.matchResultId } : null,
      status: ApplicationStatus.APPLIED,
    });

    return this.applicationRepository.save(application);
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

  async updateStatus(
    id: string,
    status: ApplicationStatus,
    recruiterId: string,
  ): Promise<Application> {
    const application = await this.findOne(id);
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    if (application.jobDescription.recruiter.id !== recruiterId) {
      throw new ForbiddenException('You do not own this job description');
    }
    application.status = status;
    return this.applicationRepository.save(application);
  }
}
