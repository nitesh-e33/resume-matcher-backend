import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';
import { JobDescription } from '../../job-description/entities/job-description.entity';

@Entity()
export class MatchResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Resume)
  resume: Resume;

  @ManyToOne(() => JobDescription)
  jobDescription: JobDescription;

  @Column('float')
  score: number;

  @Column('jsonb')
  reasoning: {
    strengths: string[];
    gaps: string[];
    summary: string;
  };

  @CreateDateColumn()
  createdAt: Date;
}
