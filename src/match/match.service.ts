import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MatchResult } from './entities/match-result.entity';
import { ResumeService } from '../resume/resume.service';
import { JobDescriptionService } from '../job-description/job-description.service';
import { AiService } from '../ai/ai.service';
import { CreateMatchDto } from './dto/create-match.dto';

@Injectable()
export class MatchService {
  constructor(
    @InjectRepository(MatchResult)
    private matchResultRepository: Repository<MatchResult>,
    private resumeService: ResumeService,
    private jobDescriptionService: JobDescriptionService,
    private aiService: AiService,
  ) {}

  async create(dto: CreateMatchDto): Promise<MatchResult> {
    const resume = await this.resumeService.findOne(dto.resumeId);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }

    const jobDescription = await this.jobDescriptionService.findOne(
      dto.jobDescriptionId,
    );
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }

    const aiResult = await this.aiService.matchResumeToJD(
      resume.extractedText,
      jobDescription.rawText,
    );

    const matchResult = this.matchResultRepository.create({
      resume,
      jobDescription,
      score: aiResult.score,
      reasoning: {
        strengths: aiResult.strengths,
        gaps: aiResult.gaps,
        summary: aiResult.summary,
      },
    });

    return this.matchResultRepository.save(matchResult);
  }

  async findAll(): Promise<MatchResult[]> {
    return this.matchResultRepository.find({
      relations: { resume: true, jobDescription: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<MatchResult | null> {
    return this.matchResultRepository.findOne({
      where: { id },
      relations: { resume: true, jobDescription: true },
    });
  }

  async remove(id: string): Promise<void> {
    const matchResult = await this.matchResultRepository.findOne({
      where: { id },
    });
    if (!matchResult) {
      throw new NotFoundException('Match result not found');
    }
    await this.matchResultRepository.remove(matchResult);
  }
}
