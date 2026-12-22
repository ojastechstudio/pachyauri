import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProductEntity } from './product.entity';

@Entity('product_images')
export class ProductImageEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => ProductEntity, (product) => product.images, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: ProductEntity;

  @Column({ type: 'text' })
  url: string;

  @Column({ type: 'varchar', nullable: true })
  cloudinaryPublicId: string | null;

  @Column({ type: 'varchar', nullable: true })
  altText: string | null;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;
}
