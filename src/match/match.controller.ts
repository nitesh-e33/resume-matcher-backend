import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  NotFoundException,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MatchService } from './match.service';
import { CreateMatchDto } from './dto/create-match.dto';
import { MatchResponseDto } from './dto/match-response.dto';

@Controller('match')
export class MatchController {
  constructor(private readonly matchService: MatchService) {}

  @Post()
  async create(@Body() dto: CreateMatchDto): Promise<MatchResponseDto> {
    const result = await this.matchService.create(dto);
    return new MatchResponseDto(result.id, result.score, result.reasoning);
  }

  @Get()
  async findAll(): Promise<MatchResponseDto[]> {
    const results = await this.matchService.findAll();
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
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.matchService.remove(id);
  }
}
