import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { CollageImageDto, ReelItemDto } from '@pachyauri/types';

@Entity('page_contents')
export class PageContentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  slug: string;

  @Column()
  title: string;

  @Column({ type: 'varchar', nullable: true })
  eyebrow: string | null;

  @Column({ type: 'text', nullable: true })
  subtitle: string | null;

  @Column({ type: 'text' })
  bodyMarkdown: string;

  @Column({ type: 'text', nullable: true })
  heroImageUrl: string | null;

  @Column({ type: 'jsonb', nullable: true })
  collageImagesJson: CollageImageDto[] | null;

  @Column({ type: 'jsonb', nullable: true })
  reelsJson: ReelItemDto[] | null;

  @Column({ type: 'varchar', nullable: true })
  metaTitle: string | null;

  @Column({ type: 'text', nullable: true })
  metaDescription: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
