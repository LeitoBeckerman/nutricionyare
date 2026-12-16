import { Body, Controller, Post } from '@nestjs/common';
import { LoginProfessionalDto } from './dto/login-professional.dto.js';
import { RegisterProfessionalDto } from './dto/register-professional.dto.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() professional: RegisterProfessionalDto) {
    return this.authService.register(professional);
  }

  @Post('login')
  login(@Body() credentials: LoginProfessionalDto) {
    return this.authService.login(credentials);
  }
}
