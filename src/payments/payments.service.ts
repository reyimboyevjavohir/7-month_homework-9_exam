import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from './payment.entity';
import { CreatePaymentDto } from './dto/payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private paymentsRepository: Repository<Payment>,
  ) {}

  create(dto: CreatePaymentDto): Promise<Payment> {
    const payment = this.paymentsRepository.create(dto);
    return this.paymentsRepository.save(payment);
  }

  findAll(): Promise<Payment[]> {
    return this.paymentsRepository.find({
      relations: ['student'],
      order: { paidAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Payment> {
    const payment = await this.paymentsRepository.findOne({
      where: { id },
      relations: ['student'],
    });
    if (!payment) throw new NotFoundException(`To\'lov #${id} topilmadi`);
    return payment;
  }

  async findByStudent(studentId: number): Promise<Payment[]> {
    return this.paymentsRepository.find({
      where: { studentId },
      order: { paidAt: 'DESC' },
    });
  }

  async findByMonth(month: string): Promise<Payment[]> {
    return this.paymentsRepository.find({
      where: { month },
      relations: ['student'],
    });
  }

  async getTotalByMonth(month: string): Promise<number> {
    const result = await this.paymentsRepository
      .createQueryBuilder('p')
      .select('SUM(p.amount)', 'total')
      .where('p.month = :month', { month })
      .getRawOne();
    return parseFloat(result?.total || '0');
  }

  async remove(id: number): Promise<{ message: string }> {
    const payment = await this.findOne(id);
    await this.paymentsRepository.remove(payment);
    return { message: 'To\'lov o\'chirildi' };
  }
}
