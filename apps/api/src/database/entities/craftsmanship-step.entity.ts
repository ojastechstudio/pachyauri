import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('craftsmanship_steps')
export class CraftsmanshipStepEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  stepNumber: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;
}
