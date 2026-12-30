import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from './entities/job-description.entity';
import { SavedJob } from './entities/saved-job.entity';
import { CreateJobDescriptionDto } from './dto/create-job-description.dto';
import { UpdateJobDescriptionDto } from './dto/update-job-description.dto';
import { User } from '../user/entities/user.entity';
import { GenerateJobDescriptionDto } from './dto/generate-job-description.dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class JobDescriptionService {
  constructor(
    @InjectRepository(JobDescription)
    private jobDescriptionRepository: Repository<JobDescription>,
    @InjectRepository(SavedJob)
    private savedJobRepository: Repository<SavedJob>,
    private aiService: AiService,
  ) {}

  async create(
    dto: CreateJobDescriptionDto,
    recruiterId: string,
  ): Promise<JobDescription> {
    const jobDescription = this.jobDescriptionRepository.create({
      ...dto,
      companyName: dto.companyName ?? null,
      location: dto.location ?? null,
      workMode: dto.workMode ?? null,
      employmentType: dto.employmentType ?? null,
      experienceLevel: dto.experienceLevel ?? null,
      salaryRange: dto.salaryRange ?? null,
      isOpen: dto.isOpen ?? true,
      recruiter: { id: recruiterId } as User,
    });
    return this.jobDescriptionRepository.save(jobDescription);
  }

  // Recruiter: apne hi JDs
  async findAllByRecruiter(recruiterId: string): Promise<JobDescription[]> {
    return this.jobDescriptionRepository.find({
      where: { recruiter: { id: recruiterId } },
      relations: { recruiter: true },
      order: { createdAt: 'DESC' },
    });
  }

  // Candidate: saare JDs (browse karne ke liye)
  async findAllPublic(): Promise<JobDescription[]> {
    return this.jobDescriptionRepository.find({
      relations: { recruiter: true },
      order: { createdAt: 'DESC' },
    });
  }

  // Public careers portal: paginated open JDs (no auth required)
  async findPublicPaginated(params: {
    page?: number;
    limit?: number;
    search?: string;
    workMode?: string;
  }): Promise<{
    items: JobDescription[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Math.floor(params.page ?? 1));
    const limit = Math.min(24, Math.max(1, Math.floor(params.limit ?? 9)));
    const search = params.search?.trim().toLowerCase();
    const workMode = params.workMode?.trim().toLowerCase();

    const qb = this.jobDescriptionRepository
      .createQueryBuilder('jd')
      .leftJoinAndSelect('jd.recruiter', 'recruiter')
      .where('jd.isOpen = :isOpen', { isOpen: true })
      .orderBy('jd.createdAt', 'DESC');

    if (workMode && workMode !== 'all') {
      qb.andWhere('LOWER(jd.workMode) = :workMode', { workMode });
    }

    if (search) {
      qb.andWhere(
        '(LOWER(jd.title) LIKE :q OR LOWER(jd.location) LIKE :q OR LOWER(jd.rawText) LIKE :q)',
        { q: `%${search}%` },
      );
    }

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findOnePublic(id: string): Promise<JobDescription | null> {
    return this.jobDescriptionRepository.findOne({
      where: { id, isOpen: true },
      relations: { recruiter: true },
    });
  }

  async findOne(id: string): Promise<JobDescription | null> {
    return this.jobDescriptionRepository.findOne({
      where: { id },
      relations: { recruiter: true },
    });
  }

  async update(
    id: string,
    dto: UpdateJobDescriptionDto,
    recruiterId: string,
  ): Promise<JobDescription> {
    const jobDescription = await this.findOne(id);
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    if (jobDescription.recruiter.id !== recruiterId) {
      throw new ForbiddenException('You do not own this job description');
    }
    Object.assign(jobDescription, dto);
    return this.jobDescriptionRepository.save(jobDescription);
  }

  async remove(id: string, recruiterId: string): Promise<void> {
    const jobDescription = await this.findOne(id);
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    if (jobDescription.recruiter.id !== recruiterId) {
      throw new ForbiddenException('You do not own this job description');
    }
    await this.jobDescriptionRepository.remove(jobDescription);
  }

  async generateDescription(
    dto: GenerateJobDescriptionDto,
  ): Promise<{ generatedText: string }> {
    const generatedText = await this.aiService.generateJobDescription(
      dto.title,
      dto.keySkills,
      dto.experienceLevel,
    );
    return { generatedText };
  }

  async toggleBookmark(
    jobDescriptionId: string,
    userId: string,
  ): Promise<{ saved: boolean }> {
    const job = await this.jobDescriptionRepository.findOne({
      where: { id: jobDescriptionId },
    });
    if (!job) {
      throw new NotFoundException('Job description not found');
    }

    const existing = await this.savedJobRepository.findOne({
      where: {
        user: { id: userId },
        jobDescription: { id: jobDescriptionId },
      },
    });

    if (existing) {
      await this.savedJobRepository.remove(existing);
      return { saved: false };
    }

    const savedJob = this.savedJobRepository.create({
      user: { id: userId } as User,
      jobDescription: { id: jobDescriptionId } as JobDescription,
    });
    await this.savedJobRepository.save(savedJob);
    return { saved: true };
  }

  async getSavedJobs(userId: string): Promise<JobDescription[]> {
    const saved = await this.savedJobRepository.find({
      where: { user: { id: userId } },
      relations: { jobDescription: { recruiter: true } },
      order: { createdAt: 'DESC' },
    });
    return saved.map((s) => s.jobDescription);
  }
}
