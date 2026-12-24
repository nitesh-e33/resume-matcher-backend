import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { Resume, ResumeSource } from './entities/resume.entity';
import { User } from '../user/entities/user.entity';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ResumeService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(Resume)
    private resumeRepository: Repository<Resume>,
    private aiService: AiService,
  ) {}

  async extractText(fileBuffer: Buffer): Promise<string> {
    if (typeof globalThis.DOMMatrix === 'undefined') {
      (globalThis as Record<string, unknown>).DOMMatrix = class DOMMatrix {};
    }
    if (typeof globalThis.ImageData === 'undefined') {
      (globalThis as Record<string, unknown>).ImageData = class ImageData {};
    }
    if (typeof globalThis.Path2D === 'undefined') {
      (globalThis as Record<string, unknown>).Path2D = class Path2D {};
    }

    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: fileBuffer });
    const result = await parser.getText();
    return result.text;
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

  // Recruiter bulk-match ke liye: SAARE resumes (Phase C me use hoga)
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
