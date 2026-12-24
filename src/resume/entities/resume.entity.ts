import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';

export enum ResumeSource {
  CANDIDATE_SELF = 'candidate_self',
  RECRUITER_SOURCED = 'recruiter_sourced',
}

@Entity()
export class Resume {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  originalFilename: string;

  @Column('text')
  extractedText: string;

  @Column()
  filePath: string;

  @Column({ type: 'bytea', nullable: true, select: false })
  fileData: Buffer | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  uploadedBy: User;

  @Column({
    type: 'enum',
    enum: ResumeSource,
    default: ResumeSource.CANDIDATE_SELF,
  })
  source: ResumeSource;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
