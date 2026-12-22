import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { HeroSlideDto } from '@pachyauri/types';

@Entity('hero_sections')
export class HeroSectionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'HANDWOVEN IN NEPAL' })
  eyebrow: string;

  @Column({ default: 'Woven by Hand,' })
  headlineLine1: string;

  @Column({ default: 'Worn with Warmth.' })
  headlineLine2Italic: string;

  @Column({ type: 'text', nullable: true })
  headlineHtml: string | null;

  @Column({
    type: 'text',
    default:
      'Fine Nepali pashmina and handcrafted wraps, woven slowly to be worn for years.',
  })
  subtitle: string;

  @Column({ type: 'text', nullable: true })
  subtitleHtml: string | null;

  @Column({ default: 'Explore Collection' })
  ctaLabel: string;

  @Column({ default: '/collections' })
  ctaHref: string;

  @Column({ type: 'text' })
  leftImageUrl: string;

  @Column({ default: '01 / THE DRAPE' })
  leftCaption: string;

  @Column({ type: 'text' })
  rightImageUrl: string;

  @Column({ default: '02 / THE WEAVE' })
  rightCaption: string;

  @Column({ default: 'THE PACHHYAURI EDIT / VOL. 01' })
  tickerText: string;

  @Column({ type: 'jsonb', nullable: true })
  slidesJson: HeroSlideDto[] | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
