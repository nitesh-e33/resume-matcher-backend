import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApplicationService } from './application.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { CreateManualApplicationDto } from './dto/create-manual-application.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { UpdateApplicationNotesDto } from './dto/update-application-notes.dto';
import { ScheduleInterviewDto } from './dto/schedule-interview.dto';
import { UpdateScorecardDto } from './dto/update-scorecard.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { ApplicationResponseDto } from './dto/application-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../user/entities/user.entity';
import { Application } from './entities/application.entity';
import { MatchResponseDto } from '../match/dto/match-response.dto';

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

  @Post('manual')
  @Roles(UserRole.RECRUITER)
  async addManualApplicant(
    @Body() dto: CreateManualApplicationDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.addManualApplicant(dto, user.sub);
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      candidate: app.candidate,
      externalCandidateName: app.externalCandidateName,
      externalCandidateEmail: app.externalCandidateEmail,
      applicationSource: app.source,
      includeCandidateEmail: true,
      jobDescription: app.jobDescription,
      resume: app.resume,
      matchResult: app.matchResult,
      recruiterNotes: app.recruiterNotes,
      phone: app.phone,
      noticePeriod: app.noticePeriod,
      currentCtc: app.currentCtc,
      expectedCtc: app.expectedCtc,
      portfolioUrl: app.portfolioUrl,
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

    const isRecruiter = user.role === UserRole.RECRUITER;

    return applications.map(
      (app) =>
        new ApplicationResponseDto({
          id: app.id,
          status: app.status,
          createdAt: app.createdAt,
          updatedAt: app.updatedAt,
          candidate: app.candidate,
          externalCandidateName: app.externalCandidateName,
          externalCandidateEmail: app.externalCandidateEmail,
          applicationSource: app.source,
          includeCandidateEmail: isRecruiter,
          jobDescription: app.jobDescription,
          resume: app.resume,
          matchResult: app.matchResult,
          recruiterNotes: isRecruiter ? app.recruiterNotes : undefined,
          phone: app.phone,
          noticePeriod: app.noticePeriod,
          currentCtc: app.currentCtc,
          expectedCtc: app.expectedCtc,
          portfolioUrl: app.portfolioUrl,
          interviewScheduledAt: app.interviewScheduledAt,
          interviewDurationMinutes: app.interviewDurationMinutes,
          interviewMode: app.interviewMode,
          interviewMeetingLink: app.interviewMeetingLink,
          interviewerName: app.interviewerName,
          interviewInstructions: app.interviewInstructions,
          scorecardTechnical: isRecruiter ? app.scorecardTechnical : undefined,
          scorecardCommunication: isRecruiter
            ? app.scorecardCommunication
            : undefined,
          scorecardProblemSolving: isRecruiter
            ? app.scorecardProblemSolving
            : undefined,
          scorecardCultureFit: isRecruiter
            ? app.scorecardCultureFit
            : undefined,
          scorecardRecommendation: isRecruiter
            ? app.scorecardRecommendation
            : undefined,
          scorecardNotes: isRecruiter ? app.scorecardNotes : undefined,
          // Candidates only see offer details once released (not internal drafts)
          offerStatus:
            isRecruiter || app.offerStatus !== 'draft'
              ? app.offerStatus
              : null,
          offeredCtc:
            isRecruiter || app.offerStatus !== 'draft' ? app.offeredCtc : null,
          joiningDate:
            isRecruiter || app.offerStatus !== 'draft' ? app.joiningDate : null,
          offerNotes:
            isRecruiter || app.offerStatus !== 'draft' ? app.offerNotes : null,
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

  @Patch(':id/notes')
  @Roles(UserRole.RECRUITER)
  async updateNotes(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationNotesDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.updateNotes(
      id,
      dto.notes,
      user.sub,
    );
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      recruiterNotes: app.recruiterNotes,
    });
  }

  @Patch(':id/interview')
  @Roles(UserRole.RECRUITER)
  async scheduleInterview(
    @Param('id') id: string,
    @Body() dto: ScheduleInterviewDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.scheduleInterview(
      id,
      dto,
      user.sub,
    );
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      interviewScheduledAt: app.interviewScheduledAt,
      interviewDurationMinutes: app.interviewDurationMinutes,
      interviewMode: app.interviewMode,
      interviewMeetingLink: app.interviewMeetingLink,
      interviewerName: app.interviewerName,
      interviewInstructions: app.interviewInstructions,
    });
  }

  @Delete(':id/interview')
  @Roles(UserRole.RECRUITER)
  async cancelInterview(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.cancelInterview(id, user.sub);
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      interviewScheduledAt: app.interviewScheduledAt,
      interviewDurationMinutes: app.interviewDurationMinutes,
      interviewMode: app.interviewMode,
      interviewMeetingLink: app.interviewMeetingLink,
      interviewerName: app.interviewerName,
      interviewInstructions: app.interviewInstructions,
    });
  }

  @Patch(':id/scorecard')
  @Roles(UserRole.RECRUITER)
  async updateScorecard(
    @Param('id') id: string,
    @Body() dto: UpdateScorecardDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.updateScorecard(
      id,
      dto,
      user.sub,
    );
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      scorecardTechnical: app.scorecardTechnical,
      scorecardCommunication: app.scorecardCommunication,
      scorecardProblemSolving: app.scorecardProblemSolving,
      scorecardCultureFit: app.scorecardCultureFit,
      scorecardRecommendation: app.scorecardRecommendation,
      scorecardNotes: app.scorecardNotes,
    });
  }

  @Patch(':id/offer')
  @Roles(UserRole.RECRUITER)
  async updateOffer(
    @Param('id') id: string,
    @Body() dto: UpdateOfferDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ApplicationResponseDto> {
    const app = await this.applicationService.updateOffer(id, dto, user.sub);
    return new ApplicationResponseDto({
      id: app.id,
      status: app.status,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      offerStatus: app.offerStatus,
      offeredCtc: app.offeredCtc,
      joiningDate: app.joiningDate,
      offerNotes: app.offerNotes,
    });
  }

  @Post(':id/match')
  @Roles(UserRole.RECRUITER)
  async matchApplication(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<MatchResponseDto> {
    const result = await this.applicationService.matchApplication(id, user.sub);
    return new MatchResponseDto(
      result.id,
      result.score,
      result.reasoning,
      result.resume,
      result.jobDescription,
    );
  }

  @Delete(':id')
  @Roles(UserRole.CANDIDATE)
  @HttpCode(HttpStatus.NO_CONTENT)
  async withdraw(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.applicationService.withdraw(id, user.sub);
  }
}
