import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { OwnerProfileDto, SiteCopyDto, SocialLinkDto } from '@pachyauri/types';

@Entity('site_config')
export class SiteConfigEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'Pachhyauri' })
  brandNameEn: string;

  @Column({ default: 'पछ्यौरी' })
  brandNameNp: string;

  @Column({ default: 'The warm heart.' })
  taglineEn: string;

  @Column({ default: 'न्यानो स्पर्श..' })
  taglineNp: string;

  @Column({ default: '/images/logo_english.jpeg' })
  logoEnglishUrl: string;

  @Column({ default: '/images/logo_nepali.jpeg' })
  logoNepaliUrl: string;

  @Column({ default: '9779800000000' })
  whatsappNumber: string;

  @Column({ default: 'care@pachyauri.com' })
  contactEmail: string;

  @Column({ default: '+977 980-0000000' })
  contactPhone: string;

  @Column({ default: 'Kathmandu, Nepal' })
  address: string;

  @Column({ type: 'varchar', nullable: true })
  instagramUrl: string | null;

  @Column({ type: 'varchar', nullable: true })
  facebookUrl: string | null;

  @Column({ default: 'Pachhyauri — Handwoven Nepali Pashmina & Wraps' })
  defaultMetaTitle: string;

  @Column({
    type: 'text',
    default:
      'Fine Nepali pashmina shawls, bridal wraps, and handcrafted stoles woven slowly on traditional handlooms in Nepal.',
  })
  defaultMetaDescription: string;

  @Column({ type: 'varchar', nullable: true })
  ogImageUrl: string | null;

  @Column({ type: 'jsonb', nullable: true })
  copyJson: SiteCopyDto | null;

  @Column({ type: 'jsonb', nullable: true })
  socialLinksJson: SocialLinkDto[] | null;

  @Column({ type: 'jsonb', nullable: true })
  ownerProfileJson: OwnerProfileDto | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
