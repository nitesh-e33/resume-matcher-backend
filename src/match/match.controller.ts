import { Controller, Post, Body } from '@nestjs/common';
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
}
