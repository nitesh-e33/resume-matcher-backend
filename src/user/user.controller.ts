import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateRecruiterDto } from './dto/create-recruiter.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from './entities/user.entity';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.RECRUITER)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('recruiters')
  async listRecruiters() {
    return this.userService.findAllRecruiters();
  }

  @Post('recruiters')
  async addRecruiter(@Body() dto: CreateRecruiterDto) {
    return this.userService.createRecruiter(dto);
  }
}
