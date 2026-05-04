import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto, AuthResponseDto } from './dto/auth.dto';
import { CreateUserDto } from '../users/dto/user.dto';
import { Role } from '../common/enums/role.enum';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) throw new UnauthorizedException('Email yoki parol noto\'g\'ri');

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
    if (!isPasswordValid) throw new UnauthorizedException('Email yoki parol noto\'g\'ri');

    if (!user.isActive) throw new UnauthorizedException('Akkaunt bloklangan');

    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    };
  }

  async seedSuperAdmin(): Promise<void> {
    const existing = await this.usersService.findByEmail('superadmin@crm.uz');
    if (!existing) {
      const dto: CreateUserDto = {
        fullName: 'Super Admin',
        email: 'superadmin@crm.uz',
        password: 'SuperAdmin123',
        role: Role.SUPERADMIN,
      };
      await this.usersService.create(dto);
      console.log('✅ SuperAdmin yaratildi: superadmin@crm.uz / SuperAdmin123');
    }
  }

  async getProfile(userId: number) {
    return this.usersService.findOne(userId);
  }
}
