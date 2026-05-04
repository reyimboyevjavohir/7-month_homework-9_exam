import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Complaint, ComplaintStatus } from './complaint.entity';
import { CreateComplaintDto, UpdateComplaintDto } from './dto/complaint.dto';

@Injectable()
export class ComplaintsService {
  constructor(
    @InjectRepository(Complaint)
    private complaintsRepository: Repository<Complaint>,
  ) {}

  create(dto: CreateComplaintDto): Promise<Complaint> {
    const complaint = this.complaintsRepository.create(dto);
    return this.complaintsRepository.save(complaint);
  }

  findAll(): Promise<Complaint[]> {
    return this.complaintsRepository.find({
      relations: ['student'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Complaint> {
    const complaint = await this.complaintsRepository.findOne({
      where: { id },
      relations: ['student'],
    });
    if (!complaint) throw new NotFoundException(`Murojaat #${id} topilmadi`);
    return complaint;
  }

  async countNew(): Promise<number> {
    return this.complaintsRepository.count({ where: { status: ComplaintStatus.NEW } });
  }

  async update(id: number, dto: UpdateComplaintDto): Promise<Complaint> {
    const complaint = await this.findOne(id);
    Object.assign(complaint, dto);
    return this.complaintsRepository.save(complaint);
  }

  async remove(id: number): Promise<{ message: string }> {
    const complaint = await this.findOne(id);
    await this.complaintsRepository.remove(complaint);
    return { message: 'Murojaat o\'chirildi' };
  }
}
