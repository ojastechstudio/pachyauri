import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('keep_alive_pings')
export class KeepAlivePingEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'github-action' })
  source: string;

  @CreateDateColumn({ type: 'timestamptz' })
  pingedAt: Date;
}
