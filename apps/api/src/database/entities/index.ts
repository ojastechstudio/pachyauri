import { AdminUserEntity } from './admin-user.entity';
import { CollectionEntity } from './collection.entity';
import { CraftsmanshipStepEntity } from './craftsmanship-step.entity';
import { EnquiryEntity } from './enquiry.entity';
import { HeroSectionEntity } from './hero-section.entity';
import { KeepAlivePingEntity } from './keep-alive-ping.entity';
import { NewsletterSubscriberEntity } from './newsletter-subscriber.entity';
import { PageContentEntity } from './page-content.entity';
import { ProductImageEntity } from './product-image.entity';
import { ProductEntity } from './product.entity';
import { SiteConfigEntity } from './site-config.entity';

export {
  AdminUserEntity,
  CollectionEntity,
  CraftsmanshipStepEntity,
  EnquiryEntity,
  HeroSectionEntity,
  KeepAlivePingEntity,
  NewsletterSubscriberEntity,
  PageContentEntity,
  ProductEntity,
  ProductImageEntity,
  SiteConfigEntity,
};

export const ALL_ENTITIES = [
  AdminUserEntity,
  SiteConfigEntity,
  HeroSectionEntity,
  CraftsmanshipStepEntity,
  CollectionEntity,
  ProductEntity,
  ProductImageEntity,
  PageContentEntity,
  EnquiryEntity,
  NewsletterSubscriberEntity,
  KeepAlivePingEntity,
];
