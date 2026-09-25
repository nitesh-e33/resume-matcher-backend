import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  NotFoundException,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { JobDescriptionService } from './job-description.service';
import { CreateJobDescriptionDto } from './dto/create-job-description.dto';
import { UpdateJobDescriptionDto } from './dto/update-job-description.dto';
import { JobDescriptionResponseDto } from './dto/job-description-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../user/entities/user.entity';
import { GenerateJobDescriptionDto } from './dto/generate-job-description.dto';

@Controller('job-descriptions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class JobDescriptionController {
  constructor(private readonly jobDescriptionService: JobDescriptionService) {}

  @Post()
  @Roles(UserRole.RECRUITER)
  async create(
    @Body() dto: CreateJobDescriptionDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.create(dto, user.sub);
    return new JobDescriptionResponseDto(
      jd.id,
      jd.title,
      jd.rawText,
      jd.companyName,
      jd.createdAt,
      jd.updatedAt,
    );
  }

  // Recruiter: apne JDs. Candidate: saare JDs (browse)
  @Get()
  async findAll(
    @CurrentUser() user: JwtPayload,
  ): Promise<JobDescriptionResponseDto[]> {
    const jds =
      user.role === UserRole.RECRUITER
        ? await this.jobDescriptionService.findAllByRecruiter(user.sub)
        : await this.jobDescriptionService.findAllPublic();

    return jds.map(
      (jd) =>
        new JobDescriptionResponseDto(
          jd.id,
          jd.title,
          jd.rawText,
          jd.companyName,
          jd.createdAt,
          jd.updatedAt,
          jd.recruiter
            ? { id: jd.recruiter.id, fullName: jd.recruiter.fullName }
            : undefined,
        ),
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.findOne(id);
    if (!jd) {
      throw new NotFoundException('Job description not found');
    }
    return new JobDescriptionResponseDto(
      jd.id,
      jd.title,
      jd.rawText,
      jd.companyName,
      jd.createdAt,
      jd.updatedAt,
      jd.recruiter
        ? { id: jd.recruiter.id, fullName: jd.recruiter.fullName }
        : undefined,
    );
  }

  @Patch(':id')
  @Roles(UserRole.RECRUITER)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateJobDescriptionDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.update(id, dto, user.sub);
    return new JobDescriptionResponseDto(
      jd.id,
      jd.title,
      jd.rawText,
      jd.companyName,
      jd.createdAt,
      jd.updatedAt,
    );
  }

  @Delete(':id')
  @Roles(UserRole.RECRUITER)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.jobDescriptionService.remove(id, user.sub);
  }

  @Post('generate')
  @Roles(UserRole.RECRUITER)
  async generate(
    @Body() dto: GenerateJobDescriptionDto,
  ): Promise<{ generatedText: string }> {
    return this.jobDescriptionService.generateDescription(dto);
  }
}
