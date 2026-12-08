import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PDFParse } from 'pdf-parse';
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
  ) {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async extractText(fileBuffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: fileBuffer });
    const result = await parser.getText();
    return result.text;
  }

  saveFile(fileBuffer: Buffer, originalFilename: string): string {
    const uniqueName = `${randomUUID()}-${originalFilename}`;
    const filePath = path.join(this.uploadDir, uniqueName);
    fs.writeFileSync(filePath, fileBuffer);
    return uniqueName;
  }

  async create(
    originalFilename: string,
    extractedText: string,
    filePath: string,
    uploadedById: string,
    source: ResumeSource = ResumeSource.CANDIDATE_SELF,
  ): Promise<Resume> {
    const resume = this.resumeRepository.create({
      originalFilename,
      extractedText,
      filePath,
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
      fs.unlinkSync(fullPath);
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
