import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from './entities/job-description.entity';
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
    private aiService: AiService,
  ) {}

  async create(
    dto: CreateJobDescriptionDto,
    recruiterId: string,
  ): Promise<JobDescription> {
    const jobDescription = this.jobDescriptionRepository.create({
      ...dto,
      companyName: dto.companyName ?? null,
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
}
