import { Body, Controller, Get, Headers, Post, Req } from '@nestjs/common';
import { loginSchema } from '@shivvilon/validation';
import type { Request } from 'express';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { AuthService } from '../application/auth.service.js';

const refreshBodySchema = z.object({
  refreshToken: z.string().min(10),
});

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Req() req: Request,
  ) {
    return this.authService.login({
      email: body.email,
      password: body.password,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Post('refresh')
  refresh(
    @Body(new ZodValidationPipe(refreshBodySchema)) body: z.infer<typeof refreshBodySchema>,
  ) {
    return this.authService.refresh(body.refreshToken);
  }

  @Post('logout')
  logout(
    @Body(new ZodValidationPipe(refreshBodySchema)) body: z.infer<typeof refreshBodySchema>,
  ) {
    return this.authService.logout(body.refreshToken);
  }

  @Get('me')
  me(@Headers('x-user-id') userId: string) {
    return this.authService.getProfile(userId);
  }
}
