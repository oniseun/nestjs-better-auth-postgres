import { Controller, Get, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthSession } from '../auth/better-auth';

@Controller('profile')
export class ProfileController {
  @Get('me')
  @UseGuards(SessionGuard)
  getMyProfile(@CurrentUser() user: AuthSession['user']) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerified,
    };
  }
}
