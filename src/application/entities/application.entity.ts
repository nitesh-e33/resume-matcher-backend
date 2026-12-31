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

export type InterviewMode = 'video' | 'phone' | 'in_person';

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

  // Candidate-provided HR screening details
  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true })
  noticePeriod: string | null;

  @Column({ type: 'varchar', nullable: true })
  currentCtc: string | null;

  @Column({ type: 'varchar', nullable: true })
  expectedCtc: string | null;

  @Column({ type: 'varchar', nullable: true })
  portfolioUrl: string | null;

  // Scheduled interview details
  @Column({ type: 'timestamptz', nullable: true })
  interviewScheduledAt: Date | null;

  @Column({ type: 'int', nullable: true })
  interviewDurationMinutes: number | null;

  @Column({ type: 'varchar', nullable: true })
  interviewMode: InterviewMode | null;

  @Column({ type: 'varchar', nullable: true })
  interviewMeetingLink: string | null;

  @Column({ type: 'varchar', nullable: true })
  interviewerName: string | null;

  @Column({ type: 'text', nullable: true })
  interviewInstructions: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
