import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './user.entity';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { Role } from '../common/enums/role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto, creatorRole?: Role): Promise<User> {
    const existing = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });
    if (existing) throw new ConflictException('Bu email allaqachon mavjud');

    // Faqat superadmin admin qo'sha oladi
    if (createUserDto.role === Role.ADMIN && creatorRole !== Role.SUPERADMIN) {
      throw new ForbiddenException('Faqat superadmin admin qo\'sha oladi');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(createUserDto.password, salt);

    const user = this.usersRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({
      select: ['id', 'fullName', 'email', 'phone', 'role', 'isActive', 'createdAt'],
    });
  }

  async findAdmins(): Promise<User[]> {
    return this.usersRepository.find({
      where: { role: Role.ADMIN },
      select: ['id', 'fullName', 'email', 'phone', 'isActive', 'createdAt'],
    });
  }

  async findOne(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
      select: ['id', 'fullName', 'email', 'phone', 'role', 'isActive', 'createdAt'],
    });
    if (!user) throw new NotFoundException(`User #${id} topilmadi`);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (updateUserDto.password) {
      const salt = await bcrypt.genSalt(10);
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, salt);
    }

    Object.assign(user, updateUserDto);
    return this.usersRepository.save(user);
  }

  async remove(id: number, requesterRole: Role): Promise<{ message: string }> {
    const user = await this.findOne(id);

    // Faqat superadmin adminni o'chira oladi
    if (user.role === Role.ADMIN && requesterRole !== Role.SUPERADMIN) {
      throw new ForbiddenException('Faqat superadmin adminni o\'chira oladi');
    }

    if (user.role === Role.SUPERADMIN) {
      throw new ForbiddenException('Superadminni o\'chirib bo\'lmaydi');
    }

    await this.usersRepository.remove(user);
    return { message: 'Foydalanuvchi o\'chirildi' };
  }

  async toggleActive(id: number): Promise<User> {
    const user = await this.findOne(id);
    user.isActive = !user.isActive;
    return this.usersRepository.save(user);
  }
}
