import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { JobDescription } from '../../job-description/entities/job-description.entity';
import { Resume } from '../../resume/entities/resume.entity';
import { MatchResult } from '../../match/entities/match-result.entity';

export enum ApplicationStatus {
  APPLIED = 'applied',
  SHORTLISTED = 'shortlisted',
  INTERVIEW = 'interview',
  REJECTED = 'rejected',
  HIRED = 'hired',
}

@Entity()
@Unique(['candidate', 'jobDescription']) // ek candidate ek JD pe ek hi baar apply kare
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  candidate: User;

  @ManyToOne(() => JobDescription, { onDelete: 'CASCADE' })
  jobDescription: JobDescription;

  @ManyToOne(() => Resume, { onDelete: 'CASCADE' })
  resume: Resume;

  @ManyToOne(() => MatchResult, { onDelete: 'SET NULL', nullable: true })
  matchResult: MatchResult | null;

  @Column({
    type: 'enum',
    enum: ApplicationStatus,
    default: ApplicationStatus.APPLIED,
  })
  status: ApplicationStatus;

  @Column({ type: 'text', nullable: true })
  recruiterNotes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
