import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ApplicationService } from './application.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { ApplicationResponseDto } from './dto/application-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../user/entities/user.entity';
import { Application } from './entities/application.entity';

@Controller('applications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApplicationController {
  constructor(private readonly applicationService: ApplicationService) {}

  @Post()
  @Roles(UserRole.CANDIDATE)
  async apply(
    @Body() dto: CreateApplicationDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.apply(dto, user.sub);
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
    });
  }

  // Candidate: /applications  → apni applications
  // Recruiter: /applications?jobDescriptionId=xxx → us JD ke applicants
  @Get()
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Query('jobDescriptionId') jobDescriptionId?: string,
  ): Promise<ApplicationResponseDto[]> {
    let applications: Application[];

    if (user.role === UserRole.CANDIDATE) {
      applications = await this.applicationService.findAllByCandidate(user.sub);
    } else {
      if (!jobDescriptionId) {
        throw new ForbiddenException('jobDescriptionId query param required');
      }
      applications = await this.applicationService.findAllByJobDescription(
        jobDescriptionId,
        user.sub,
      );
    }

    return applications.map(
      (app) =>
        new ApplicationResponseDto({
          id: app.id,
          status: app.status,
          createdAt: app.createdAt,
          updatedAt: app.updatedAt,
          candidate: app.candidate,
          jobDescription: app.jobDescription,
          resume: app.resume,
          matchResult: app.matchResult,
        }),
    );
  }

  @Patch(':id/status')
  @Roles(UserRole.RECRUITER)
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.updateStatus(
      id,
      dto.status,
      user.sub,
    );
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
    });
  }
}
