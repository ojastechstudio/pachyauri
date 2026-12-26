import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CollectionEntity } from './collection.entity';
import { ProductImageEntity } from './product-image.entity';

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  slug: string;

  @Column({ type: 'varchar', unique: true, nullable: true })
  sku: string | null;

  @Column()
  name: string;

  @Column({ type: 'varchar', nullable: true })
  nameNp: string | null;

  @Column({ type: 'int' })
  priceNpr: number;

  @Column({ type: 'int', nullable: true })
  compareAtPriceNpr: number | null;

  @Column({ type: 'varchar', default: 'ACTIVE' })
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

  @Column({ type: 'varchar', nullable: true, default: 'NPR' })
  currency: string | null;

  @Column({ type: 'varchar', nullable: true })
  unit: string | null;

  @Column({ type: 'jsonb', nullable: true })
  tags: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  colorsJson: Array<{
    name: string;
    hex: string;
    mode?: 'display' | 'link' | 'photo';
    linkedProductId?: string | null;
    linkedProductSlug?: string | null;
    linkedProductName?: string | null;
    linkedProductImageUrl?: string | null;
    imageUrl?: string | null;
  }> | null;

  @Column({ type: 'jsonb', nullable: true })
  variantsJson: Array<{ name: string; values: string[] }> | null;

  @Column({ type: 'jsonb', nullable: true })
  attributesJson: Array<{ key: string; value: string }> | null;

  @Column({ type: 'text', nullable: true })
  shortDescription: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', nullable: true })
  material: string | null;

  @Column({ type: 'varchar', nullable: true })
  dimensions: string | null;

  @Column({ type: 'varchar', nullable: true, default: 'Handwoven in Nepal' })
  origin: string | null;

  @Column({ type: 'text', nullable: true })
  careInstructions: string | null;

  @Column({ type: 'varchar', nullable: true })
  colorway: string | null;

  @Column({ type: 'varchar', nullable: true })
  editionBadge: string | null;

  @Column({ default: false })
  showInCollections: boolean;

  @Column({ default: false })
  isSignature: boolean;

  @Column({ default: false })
  isCurated: boolean;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 10 })
  stockCount: number;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'uuid', nullable: true })
  collectionId: string | null;

  @ManyToOne(() => CollectionEntity, (collection) => collection.products, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'collectionId' })
  collection: CollectionEntity | null;

  @OneToMany(() => ProductImageEntity, (image) => image.product, {
    cascade: true,
    eager: true,
  })
  images: ProductImageEntity[];

  @Column({ type: 'varchar', nullable: true })
  metaTitle: string | null;

  @Column({ type: 'text', nullable: true })
  metaDescription: string | null;

  @Column({ type: 'text', nullable: true })
  ogImageUrl: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
