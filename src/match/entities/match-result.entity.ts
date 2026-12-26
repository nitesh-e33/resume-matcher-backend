import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';
import { JobDescription } from '../../job-description/entities/job-description.entity';
import type { AuthenticityAnalysis } from '../../ai/ai.service';

@Entity()
export class MatchResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Resume, { onDelete: 'CASCADE' })
  resume: Resume;

  @ManyToOne(() => JobDescription, { onDelete: 'CASCADE' })
  jobDescription: JobDescription;

  @Column('float')
  score: number;

  @Column('jsonb')
  reasoning: {
    strengths: string[];
    gaps: string[];
    summary: string;
    authenticity?: AuthenticityAnalysis;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
