import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from './entities/job-description.entity';
import { CreateJobDescriptionDto } from './dto/create-job-description.dto';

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
}
