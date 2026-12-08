import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity()
export class JobDescription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column('text')
  rawText: string;

  @Column({ type: 'varchar', nullable: true })
  companyName: string | null;

  @Column({ type: 'varchar', nullable: true })
  location: string | null;

  @Column({ type: 'varchar', nullable: true })
  workMode: string | null;

  @Column({ type: 'varchar', nullable: true })
  employmentType: string | null;

  @Column({ type: 'varchar', nullable: true })
  experienceLevel: string | null;

  @Column({ type: 'varchar', nullable: true })
  salaryRange: string | null;

  @Column({ type: 'boolean', default: true })
  isOpen: boolean;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  recruiter: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
