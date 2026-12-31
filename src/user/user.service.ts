import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './entities/user.entity';
import { CreateRecruiterDto } from './dto/create-recruiter.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async create(data: Partial<User>): Promise<User> {
    const user = this.userRepository.create(data);
    return this.userRepository.save(user);
  }

  async findAllRecruiters() {
    return this.userRepository.find({
      where: { role: UserRole.RECRUITER },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        companyName: true,
        createdAt: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async createRecruiter(dto: CreateRecruiterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const saved = await this.userRepository.save(
      this.userRepository.create({
        email: normalizedEmail,
        fullName: dto.fullName.trim(),
        passwordHash,
        role: UserRole.RECRUITER,
        companyName: dto.companyName?.trim() || 'Khelo Tech',
      }),
    );

    return {
      id: saved.id,
      email: saved.email,
      fullName: saved.fullName,
      role: saved.role,
      companyName: saved.companyName,
      createdAt: saved.createdAt,
    };
  }
}
