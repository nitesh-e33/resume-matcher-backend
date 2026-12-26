import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  Query,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { MatchService } from './match.service';
import { CreateCandidateMatchDto } from './dto/create-candidate-match.dto';
import { CreateBulkMatchDto } from './dto/create-bulk-match.dto';
import { MatchResponseDto } from './dto/match-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../user/entities/user.entity';
import { CreateSuggestionsDto } from './dto/create-suggestions.dto';
import { CreateCoverLetterDto } from './dto/create-cover-letter.dto';
import { EvaluateInterviewDto } from './dto/evaluate-interview.dto';
import { CreateExternalMatchDto } from './dto/create-external-match.dto';

@Controller('match')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MatchController {
  constructor(private readonly matchService: MatchService) {}

  // Candidate self-match
  @Post()
  @Roles(UserRole.CANDIDATE)
  async create(
    @Body() dto: CreateCandidateMatchDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<MatchResponseDto> {
    const result = await this.matchService.createCandidateMatch(dto, user.sub);
    return new MatchResponseDto(result.id, result.score, result.reasoning);
  }

  // Candidate match vs external live job (LinkedIn / Indeed / Remotive)
  @Post('external')
  @Roles(UserRole.CANDIDATE)
  async createExternal(
    @Body() dto: CreateExternalMatchDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.matchService.createExternalMatch(dto, user.sub);
  }

  // Recruiter bulk-match
  @Post('bulk')
  @Roles(UserRole.RECRUITER)
  async createBulk(
    @Body() dto: CreateBulkMatchDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<MatchResponseDto[]> {
    const results = await this.matchService.createBulkMatch(dto, user.sub);
    return results.map(
      (r) =>
        new MatchResponseDto(
          r.id,
          r.score,
          r.reasoning,
          r.resume,
          r.jobDescription,
        ),
    );
  }

  @Get()
  async findAll(@CurrentUser() user: JwtPayload): Promise<MatchResponseDto[]> {
    const results = await this.matchService.findAllForUser(user.sub, user.role);
    return results.map(
      (r) =>
        new MatchResponseDto(
          r.id,
          r.score,
          r.reasoning,
          r.resume,
          r.jobDescription,
        ),
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<MatchResponseDto> {
    const result = await this.matchService.findOne(id);
    if (!result) {
      throw new NotFoundException('Match result not found');
    }
    return new MatchResponseDto(
      result.id,
      result.score,
      result.reasoning,
      result.resume,
      result.jobDescription,
    );
  }

  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.matchService.remove(id, user.sub, user.role);
  }

  @Post(':id/authenticity')
  async analyzeAuthenticity(
    @Param('id') id: string,
    @Query('refresh') refresh: string | undefined,
    @CurrentUser() user: JwtPayload,
  ): Promise<MatchResponseDto> {
    const result = await this.matchService.analyzeAuthenticity(
      id,
      user.sub,
      user.role,
      refresh === 'true',
    );
    return new MatchResponseDto(
      result.id,
      result.score,
      result.reasoning,
      result.resume,
      result.jobDescription,
    );
  }

  @Post('suggestions')
  @Roles(UserRole.CANDIDATE)
  async getSuggestions(
    @Body() dto: CreateSuggestionsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.matchService.getResumeSuggestions(dto, user.sub);
  }

  @Post('cover-letter')
  @Roles(UserRole.CANDIDATE)
  async generateCoverLetter(
    @Body() dto: CreateCoverLetterDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.matchService.generateCoverLetter(dto, user.sub);
  }

  @Post('rewrite-bullets')
  @Roles(UserRole.CANDIDATE)
  async rewriteBullets(
    @Body() dto: CreateSuggestionsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.matchService.rewriteBullets(dto, user.sub);
  }

  @Post('interview-prep')
  async generateInterviewPrep(
    @Body() dto: CreateSuggestionsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.matchService.generateInterviewPrep(dto, user.sub, user.role);
  }

  @Post('interview-evaluate')
  @Roles(UserRole.CANDIDATE)
  async evaluateInterviewAnswer(@Body() dto: EvaluateInterviewDto) {
    return this.matchService.evaluateInterviewAnswer(dto);
  }
}
