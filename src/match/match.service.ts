import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MatchResult } from './entities/match-result.entity';
import { Resume } from '../resume/entities/resume.entity';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { ResumeService } from '../resume/resume.service';
import { JobDescriptionService } from '../job-description/job-description.service';
import { AiService } from '../ai/ai.service';
import { CreateCandidateMatchDto } from './dto/create-candidate-match.dto';
import { CreateBulkMatchDto } from './dto/create-bulk-match.dto';
import { UserRole } from '../user/entities/user.entity';
import { CreateSuggestionsDto } from './dto/create-suggestions.dto';
import { CreateCoverLetterDto } from './dto/create-cover-letter.dto';
import { EvaluateInterviewDto } from './dto/evaluate-interview.dto';

@Injectable()
export class MatchService {
  constructor(
    @InjectRepository(MatchResult)
    private matchResultRepository: Repository<MatchResult>,
    private resumeService: ResumeService,
    private jobDescriptionService: JobDescriptionService,
    private aiService: AiService,
  ) {}

  private async loadCandidateResumeAndJD(
    resumeId: string,
    jobDescriptionId: string,
    candidateId: string,
  ): Promise<{ resume: Resume; jobDescription: JobDescription }> {
    const resume = await this.resumeService.findOne(resumeId);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    if (resume.uploadedBy.id !== candidateId) {
      throw new ForbiddenException('You do not own this resume');
    }

    const jobDescription =
      await this.jobDescriptionService.findOne(jobDescriptionId);
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }

    return { resume, jobDescription };
  }

  // Candidate: apna resume vs koi bhi JD
  async createCandidateMatch(
    dto: CreateCandidateMatchDto,
    candidateId: string,
  ): Promise<MatchResult> {
    const { resume, jobDescription } = await this.loadCandidateResumeAndJD(
      dto.resumeId,
      dto.jobDescriptionId,
      candidateId,
    );
    return this.runMatch(resume, jobDescription);
  }

  // Recruiter: apni JD vs SAARE resumes (bulk, ranked)
  async createBulkMatch(
    dto: CreateBulkMatchDto,
    recruiterId: string,
  ): Promise<MatchResult[]> {
    const jobDescription = await this.jobDescriptionService.findOne(
      dto.jobDescriptionId,
    );
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    if (jobDescription.recruiter.id !== recruiterId) {
      throw new ForbiddenException('You do not own this job description');
    }

    const resumes = dto.resumeIds?.length
      ? await this.resumeService.findByIds(dto.resumeIds)
      : await this.resumeService.findAll();

    const results: MatchResult[] = [];
    for (const resume of resumes) {
      const result = await this.runMatch(resume, jobDescription);
      results.push(result);
    }

    return results.sort((a, b) => b.score - a.score);
  }

  private async runMatch(
    resume: Resume,
    jobDescription: JobDescription,
  ): Promise<MatchResult> {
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

  async findAllForUser(userId: string, role: UserRole): Promise<MatchResult[]> {
    const qb = this.matchResultRepository
      .createQueryBuilder('match')
      .leftJoinAndSelect('match.resume', 'resume')
      .leftJoinAndSelect('match.jobDescription', 'jobDescription')
      .orderBy('match.createdAt', 'DESC');

    if (role === UserRole.CANDIDATE) {
      qb.where('resume.uploadedById = :userId', { userId });
    } else {
      qb.where('jobDescription.recruiterId = :userId', { userId });
    }

    return qb.getMany();
  }

  async findOne(id: string): Promise<MatchResult | null> {
    return this.matchResultRepository.findOne({
      where: { id },
      relations: {
        resume: { uploadedBy: true },
        jobDescription: { recruiter: true },
      },
    });
  }

  async remove(id: string, userId: string, role: UserRole): Promise<void> {
    const match = await this.findOne(id);
    if (!match) {
      throw new NotFoundException('Match result not found');
    }
    const isOwner =
      role === UserRole.CANDIDATE
        ? match.resume.uploadedBy.id === userId
        : match.jobDescription.recruiter.id === userId;

    if (!isOwner) {
      throw new ForbiddenException('You do not own this match result');
    }
    await this.matchResultRepository.remove(match);
  }

  async getResumeSuggestions(dto: CreateSuggestionsDto, candidateId: string) {
    const { resume, jobDescription } = await this.loadCandidateResumeAndJD(
      dto.resumeId,
      dto.jobDescriptionId,
      candidateId,
    );
    return this.aiService.generateResumeSuggestions(
      resume.extractedText,
      jobDescription.rawText,
    );
  }

  async generateCoverLetter(dto: CreateCoverLetterDto, candidateId: string) {
    const { resume, jobDescription } = await this.loadCandidateResumeAndJD(
      dto.resumeId,
      dto.jobDescriptionId,
      candidateId,
    );
    return this.aiService.generateCoverLetter(
      resume.extractedText,
      jobDescription.rawText,
      resume.uploadedBy?.fullName,
      dto.tone,
    );
  }

  async rewriteBullets(dto: CreateSuggestionsDto, candidateId: string) {
    const { resume, jobDescription } = await this.loadCandidateResumeAndJD(
      dto.resumeId,
      dto.jobDescriptionId,
      candidateId,
    );
    return this.aiService.rewriteResumeBullets(
      resume.extractedText,
      jobDescription.rawText,
    );
  }

  async generateInterviewPrep(
    dto: CreateSuggestionsDto,
    userId: string,
    role: UserRole,
  ) {
    if (role === UserRole.CANDIDATE) {
      const { resume, jobDescription } = await this.loadCandidateResumeAndJD(
        dto.resumeId,
        dto.jobDescriptionId,
        userId,
      );
      return this.aiService.generateInterviewPrep(
        resume.extractedText,
        jobDescription.rawText,
      );
    }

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
    if (jobDescription.recruiter.id !== userId) {
      throw new ForbiddenException('You do not own this job description');
    }
    return this.aiService.generateInterviewPrep(
      resume.extractedText,
      jobDescription.rawText,
    );
  }

  async evaluateInterviewAnswer(dto: EvaluateInterviewDto) {
    const jobDescription = await this.jobDescriptionService.findOne(
      dto.jobDescriptionId,
    );
    if (!jobDescription) {
      throw new NotFoundException('Job description not found');
    }
    return this.aiService.evaluateInterviewAnswer(
      dto.question,
      dto.answer,
      jobDescription.rawText,
    );
  }
}
