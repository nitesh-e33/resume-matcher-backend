import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { Resume } from '../resume/entities/resume.entity';
import { MatchResult } from '../match/entities/match-result.entity';
import { UserRole } from '../user/entities/user.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(JobDescription)
    private jdRepository: Repository<JobDescription>,
    @InjectRepository(Resume)
    private resumeRepository: Repository<Resume>,
    @InjectRepository(MatchResult)
    private matchRepository: Repository<MatchResult>,
  ) {}

  async getStats(userId: string, role: UserRole) {
    if (role === UserRole.RECRUITER) {
      return this.getRecruiterStats(userId);
    }
    return this.getCandidateStats(userId);
  }

  private async getRecruiterStats(recruiterId: string) {
    const totalJobDescriptions = await this.jdRepository.count({
      where: { recruiter: { id: recruiterId } },
    });

    const matchQb = () =>
      this.matchRepository
        .createQueryBuilder('match')
        .leftJoin('match.jobDescription', 'jd')
        .where('jd.recruiterId = :recruiterId', { recruiterId });

    const totalMatches = await matchQb().getCount();

    const avgResult = await matchQb()
      .select('AVG(match.score)', 'avg')
      .getRawOne<{ avg: string | null }>();
    const averageScore = avgResult?.avg
      ? Math.round(parseFloat(avgResult.avg))
      : 0;

    const recentMatchesRaw = await this.matchRepository
      .createQueryBuilder('match')
      .leftJoinAndSelect('match.jobDescription', 'jobDescription')
      .leftJoinAndSelect('match.resume', 'resume')
      .where('jobDescription.recruiterId = :recruiterId', { recruiterId })
      .orderBy('match.createdAt', 'DESC')
      .take(5)
      .getMany();

    return {
      totalJobDescriptions,
      totalResumes: 0, // recruiter ke liye directly relevant nahi
      totalMatches,
      averageScore,
      recentMatches: recentMatchesRaw.map((m) => ({
        id: m.id,
        score: m.score,
        jobDescriptionTitle: m.jobDescription?.title ?? 'Unknown',
        resumeFilename: m.resume?.originalFilename ?? 'Unknown',
        createdAt: m.createdAt,
      })),
    };
  }

  private async getCandidateStats(candidateId: string) {
    const totalJobDescriptions = await this.jdRepository.count(); // browse-able jobs

    const totalResumes = await this.resumeRepository.count({
      where: { uploadedBy: { id: candidateId } },
    });

    const matchQb = () =>
      this.matchRepository
        .createQueryBuilder('match')
        .leftJoin('match.resume', 'resume')
        .where('resume.uploadedById = :candidateId', { candidateId });

    const totalMatches = await matchQb().getCount();

    const avgResult = await matchQb()
      .select('AVG(match.score)', 'avg')
      .getRawOne<{ avg: string | null }>();
    const averageScore = avgResult?.avg
      ? Math.round(parseFloat(avgResult.avg))
      : 0;

    const recentMatchesRaw = await this.matchRepository
      .createQueryBuilder('match')
      .leftJoinAndSelect('match.jobDescription', 'jobDescription')
      .leftJoinAndSelect('match.resume', 'resume')
      .where('resume.uploadedById = :candidateId', { candidateId })
      .orderBy('match.createdAt', 'DESC')
      .take(5)
      .getMany();

    return {
      totalJobDescriptions,
      totalResumes,
      totalMatches,
      averageScore,
      recentMatches: recentMatchesRaw.map((m) => ({
        id: m.id,
        score: m.score,
        jobDescriptionTitle: m.jobDescription?.title ?? 'Unknown',
        resumeFilename: m.resume?.originalFilename ?? 'Unknown',
        createdAt: m.createdAt,
      })),
    };
  }
}
