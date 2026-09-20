import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from './entities/job-description.entity';
import { CreateJobDescriptionDto } from './dto/create-job-description.dto';
import { UpdateJobDescriptionDto } from './dto/update-job-description.dto';

@Injectable()
export class JobDescriptionService {
  constructor(
    @InjectRepository(JobDescription)
    private jobDescriptionRepository: Repository<JobDescription>,
  ) {}

  async create(dto: CreateJobDescriptionDto): Promise<JobDescription> {
    const jobDescription = this.jobDescriptionRepository.create(dto);
    return this.jobDescriptionRepository.save(jobDescription);
  }

  async findAll(): Promise<JobDescription[]> {
    return this.jobDescriptionRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<JobDescription | null> {
    return this.jobDescriptionRepository.findOne({ where: { id } });
  }

  async update(
    id: string,
    dto: UpdateJobDescriptionDto,
  ): Promise<JobDescription> {
    const jobDescription = await this.findOne(id);
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    Object.assign(jobDescription, dto);
    return this.jobDescriptionRepository.save(jobDescription);
  }

  async remove(id: string): Promise<void> {
    const jobDescription = await this.findOne(id);
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    await this.jobDescriptionRepository.remove(jobDescription);
  }
}
