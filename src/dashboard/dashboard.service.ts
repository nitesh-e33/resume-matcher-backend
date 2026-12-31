import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { Resume } from '../resume/entities/resume.entity';
import { MatchResult } from '../match/entities/match-result.entity';
import {
  Application,
  ApplicationStatus,
} from '../application/entities/application.entity';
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
    @InjectRepository(Application)
    private applicationRepository: Repository<Application>,
  ) {}

  async getStats(userId: string, role: UserRole) {
    if (role === UserRole.RECRUITER) {
      return this.getRecruiterStats(userId);
    }
    return this.getCandidateStats(userId);
  }

  private async getRecruiterStats(recruiterId: string) {
    const jds = await this.jdRepository.find({
      where: { recruiter: { id: recruiterId } },
      order: { createdAt: 'DESC' },
    });
    const totalJobDescriptions = jds.length;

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

    const applications = await this.applicationRepository
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.jobDescription', 'jd')
      .leftJoinAndSelect('app.matchResult', 'matchResult')
      .where('jd.recruiterId = :recruiterId', { recruiterId })
      .getMany();

    const funnel = {
      applied: 0,
      shortlisted: 0,
      interview: 0,
      hired: 0,
      rejected: 0,
      totalApplications: applications.length,
    };

    const jobBuckets = new Map<
      string,
      {
        applicantCount: number;
        shortlistedCount: number;
        interviewCount: number;
        hiredCount: number;
        scores: number[];
      }
    >();

    for (const app of applications) {
      if (app.status === ApplicationStatus.APPLIED) funnel.applied += 1;
      else if (app.status === ApplicationStatus.SHORTLISTED)
        funnel.shortlisted += 1;
      else if (app.status === ApplicationStatus.INTERVIEW)
        funnel.interview += 1;
      else if (app.status === ApplicationStatus.HIRED) funnel.hired += 1;
      else if (app.status === ApplicationStatus.REJECTED) funnel.rejected += 1;

      const jdId = app.jobDescription?.id;
      if (!jdId) continue;
      const bucket = jobBuckets.get(jdId) ?? {
        applicantCount: 0,
        shortlistedCount: 0,
        interviewCount: 0,
        hiredCount: 0,
        scores: [],
      };
      bucket.applicantCount += 1;
      if (app.status === ApplicationStatus.SHORTLISTED)
        bucket.shortlistedCount += 1;
      if (app.status === ApplicationStatus.INTERVIEW)
        bucket.interviewCount += 1;
      if (app.status === ApplicationStatus.HIRED) bucket.hiredCount += 1;
      if (app.matchResult?.score !== undefined) {
        bucket.scores.push(app.matchResult.score);
      }
      jobBuckets.set(jdId, bucket);
    }

    const perJobStats = jds
      .slice(0, 6)
      .map((jd) => {
        const b = jobBuckets.get(jd.id);
        const avgMatch =
          b && b.scores.length > 0
            ? Math.round(b.scores.reduce((s, n) => s + n, 0) / b.scores.length)
            : null;
        return {
          id: jd.id,
          title: jd.title,
          isOpen: jd.isOpen,
          applicantCount: b?.applicantCount ?? 0,
          shortlistedCount: b?.shortlistedCount ?? 0,
          interviewCount: b?.interviewCount ?? 0,
          hiredCount: b?.hiredCount ?? 0,
          averageMatchScore: avgMatch,
        };
      });

    return {
      totalJobDescriptions,
      totalResumes: 0,
      totalApplications: applications.length,
      totalMatches,
      averageScore,
      funnel,
      perJobStats,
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
    const totalJobDescriptions = await this.jdRepository.count();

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
