import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import pdfParse from 'pdf-parse';
// Static imports so serverless bundlers (Vercel) include pdf-parse's internal pdf.js + worker
import 'pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js';
import 'pdf-parse/lib/pdf.js/v1.10.100/build/pdf.worker.js';
import { Resume, ResumeSource } from './entities/resume.entity';
import { User } from '../user/entities/user.entity';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ResumeService {
  private readonly logger = new Logger(ResumeService.name);
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(Resume)
    private resumeRepository: Repository<Resume>,
    private aiService: AiService,
  ) {}

  async extractText(fileBuffer: Buffer): Promise<string> {
    try {
      const result = await pdfParse(fileBuffer);
      // PostgreSQL text columns cannot store null bytes (\u0000)
      return (result.text ?? '').replaceAll('\0', '').trim();
    } catch (err) {
      const e = err as { name?: string; message?: string; details?: unknown };
      const detailsText =
        e?.details === undefined
          ? ''
          : ` (details: ${typeof e.details === 'string' ? e.details : JSON.stringify(e.details)})`;
      this.logger.error(
        `PDF extraction failed: ${e?.name ?? 'Error'} - ${e?.message ?? 'unknown error'}${detailsText}`,
      );
      if (e?.name === 'PasswordException') {
        throw new BadRequestException(
          'This PDF is password-protected. Please upload an unlocked PDF.',
        );
      }
      throw new BadRequestException(
        `Could not read text from this PDF (${e?.message || 'unsupported or corrupted PDF'}). Try re-saving or exporting it as a standard PDF.`,
      );
    }
  }

  generateFilename(originalFilename: string): string {
    return `${randomUUID()}-${originalFilename}`;
  }

  async create(
    originalFilename: string,
    extractedText: string,
    filePath: string,
    uploadedById: string,
    source: ResumeSource = ResumeSource.CANDIDATE_SELF,
    fileData: Buffer | null = null,
  ): Promise<Resume> {
    const resume = this.resumeRepository.create({
      originalFilename,
      extractedText,
      filePath,
      fileData,
      uploadedBy: { id: uploadedById } as User,
      source,
    });
    return this.resumeRepository.save(resume);
  }

  // Candidate: sirf apne uploaded resumes
  async findAllByUploader(userId: string): Promise<Resume[]> {
    return this.resumeRepository.find({
      where: { uploadedBy: { id: userId } },
      relations: { uploadedBy: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Resume | null> {
    return this.resumeRepository.findOne({
      where: { id },
      relations: { uploadedBy: true },
    });
  }

  async findOneWithFile(id: string): Promise<Resume | null> {
    return this.resumeRepository
      .createQueryBuilder('resume')
      .leftJoinAndSelect('resume.uploadedBy', 'uploadedBy')
      .addSelect('resume.fileData')
      .where('resume.id = :id', { id })
      .getOne();
  }

  // Recruiter: sirf apne uploaded resumes ya wo resumes jinhone uski JD par apply kiya hai
  async findAllForRecruiter(recruiterId: string): Promise<Resume[]> {
    return this.resumeRepository
      .createQueryBuilder('resume')
      .leftJoinAndSelect('resume.uploadedBy', 'uploadedBy')
      .where('resume."uploadedById" = :recruiterId', { recruiterId })
      .orWhere(
        `EXISTS (
          SELECT 1 FROM "application" app
          INNER JOIN "job_description" jd ON jd."id" = app."jobDescriptionId"
          WHERE app."resumeId" = resume."id"
            AND jd."recruiterId" = :recruiterId
        )`,
        { recruiterId },
      )
      .orderBy('resume.createdAt', 'DESC')
      .getMany();
  }

  async findByIdsForRecruiter(
    ids: string[],
    recruiterId: string,
  ): Promise<Resume[]> {
    if (!ids.length) {
      return [];
    }
    return this.resumeRepository
      .createQueryBuilder('resume')
      .leftJoinAndSelect('resume.uploadedBy', 'uploadedBy')
      .where('resume.id IN (:...ids)', { ids })
      .andWhere(
        `(resume."uploadedById" = :recruiterId OR EXISTS (
          SELECT 1 FROM "application" app
          INNER JOIN "job_description" jd ON jd."id" = app."jobDescriptionId"
          WHERE app."resumeId" = resume."id"
            AND jd."recruiterId" = :recruiterId
        ))`,
        { recruiterId },
      )
      .orderBy('resume.createdAt', 'DESC')
      .getMany();
  }

  async canRecruiterAccessResume(
    resumeId: string,
    recruiterId: string,
  ): Promise<boolean> {
    const count = await this.resumeRepository
      .createQueryBuilder('resume')
      .where('resume.id = :resumeId', { resumeId })
      .andWhere(
        `(resume."uploadedById" = :recruiterId OR EXISTS (
          SELECT 1 FROM "application" app
          INNER JOIN "job_description" jd ON jd."id" = app."jobDescriptionId"
          WHERE app."resumeId" = resume."id"
            AND jd."recruiterId" = :recruiterId
        ))`,
        { recruiterId },
      )
      .getCount();
    return count > 0;
  }

  async findAll(): Promise<Resume[]> {
    return this.resumeRepository.find({
      relations: { uploadedBy: true },
      order: { createdAt: 'DESC' },
    });
  }

  getFilePath(filename: string): string {
    return path.join(this.uploadDir, filename);
  }

  async remove(id: string, userId: string): Promise<void> {
    const resume = await this.findOne(id);
    if (!resume) {
      return;
    }
    if (resume.uploadedBy.id !== userId) {
      throw new ForbiddenException('You do not own this resume');
    }
    const fullPath = this.getFilePath(resume.filePath);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch {
        // Ignore read-only filesystem errors (e.g. serverless deployments)
      }
    }
    await this.resumeRepository.remove(resume);
  }

  async findByIds(ids: string[]): Promise<Resume[]> {
    return this.resumeRepository.find({
      where: { id: In(ids) },
      relations: { uploadedBy: true },
    });
  }

  async askQuestion(id: string, question: string): Promise<string> {
    const resume = await this.findOne(id);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    return this.aiService.askAboutResume(resume.extractedText, question);
  }
}
