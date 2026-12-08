import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  Unique,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { JobDescription } from './job-description.entity';

@Entity()
@Unique(['user', 'jobDescription'])
export class SavedJob {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => JobDescription, { onDelete: 'CASCADE' })
  jobDescription: JobDescription;

  @CreateDateColumn()
  createdAt: Date;
}
