import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { EnquiryItemDto, EnquiryStatus, EnquiryType } from '@pachyauri/types';

@Entity('enquiries')
export class EnquiryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: true })
  orderCode: string | null;

  @Column({ type: 'varchar', default: 'WHATSAPP_BOOKING' })
  type: EnquiryType;

  @Column()
  customerName: string;

  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true })
  email: string | null;

  @Column({ type: 'varchar', nullable: true })
  subject: string | null;

  @Column({ type: 'text', nullable: true })
  message: string | null;

  @Column({ type: 'text', nullable: true })
  deliveryAddress: string | null;

  @Column({ type: 'jsonb', nullable: true })
  itemsJson: EnquiryItemDto[] | null;

  @Column({ type: 'int', nullable: true })
  totalNpr: number | null;

  @Column({ type: 'varchar', default: 'NEW' })
  status: EnquiryStatus;

  @Column({ type: 'text', nullable: true })
  adminNotes: string | null;

  @Column({ type: 'text', nullable: true })
  whatsappUrl: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
