import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';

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

  @CreateDateColumn()
  createdAt: Date;
}
