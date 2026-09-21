import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { Resume } from '../resume/entities/resume.entity';
import { MatchResult } from '../match/entities/match-result.entity';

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

  async getStats() {
    const [totalJDs, totalResumes, totalMatches, recentMatches] =
      await Promise.all([
        this.jdRepository.count(),
        this.resumeRepository.count(),
        this.matchRepository.count(),
        this.matchRepository.find({
          relations: { resume: true, jobDescription: true },
          order: { createdAt: 'DESC' },
          take: 5,
        }),
      ]);

    const avgScoreResult = await this.matchRepository
      .createQueryBuilder('match')
      .select('AVG(match.score)', 'avg')
      .getRawOne<{ avg: string | null }>();

    const averageScore = avgScoreResult?.avg
      ? Math.round(parseFloat(avgScoreResult.avg))
      : 0;

    return {
      totalJobDescriptions: totalJDs,
      totalResumes: totalResumes,
      totalMatches: totalMatches,
      averageScore,
      recentMatches: recentMatches.map((m) => ({
        id: m.id,
        score: m.score,
        jobDescriptionTitle: m.jobDescription?.title ?? 'Unknown',
        resumeFilename: m.resume?.originalFilename ?? 'Unknown',
        createdAt: m.createdAt,
      })),
    };
  }
}
