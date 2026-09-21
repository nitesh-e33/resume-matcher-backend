import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PDFParse } from 'pdf-parse';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { Resume } from './entities/resume.entity';

@Injectable()
export class ResumeService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(Resume)
    private resumeRepository: Repository<Resume>,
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
    return uniqueName; // DB me sirf filename store karenge, absolute path nahi
  }

  async create(
    originalFilename: string,
    extractedText: string,
    filePath: string,
  ): Promise<Resume> {
    const resume = this.resumeRepository.create({
      originalFilename,
      extractedText,
      filePath,
    });
    return this.resumeRepository.save(resume);
  }

  async findAll(): Promise<Resume[]> {
    return this.resumeRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Resume | null> {
    return this.resumeRepository.findOne({ where: { id } });
  }

  getFilePath(filename: string): string {
    return path.join(this.uploadDir, filename);
  }

  async remove(id: string): Promise<void> {
    const resume = await this.findOne(id);
    if (!resume) {
      return;
    }
    const fullPath = this.getFilePath(resume.filePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath); // disk se bhi file delete karo
    }
    await this.resumeRepository.remove(resume);
  }
}
