import type { SocialLinkDto } from '@pachyauri/types';
import {
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Share2,
  Youtube,
} from 'lucide-react';

function renderSocialIcon(platform: string) {
  const key = (platform || '').toLowerCase();
  if (key.includes('insta')) return <Instagram className="h-3.5 w-3.5" />;
  if (key.includes('face')) return <Facebook className="h-3.5 w-3.5" />;
  if (key.includes('you')) return <Youtube className="h-3.5 w-3.5" />;
  if (key.includes('link')) return <Linkedin className="h-3.5 w-3.5" />;
  if (key.includes('web') || key.includes('site')) return <Globe className="h-3.5 w-3.5" />;
  return <Share2 className="h-3.5 w-3.5" />;
}

export function SocialLinksRow({
  links,
  variant = 'light',
  className = '',
}: {
  links?: SocialLinkDto[] | null;
  variant?: 'light' | 'dark';
  className?: string;
}) {
  const valid = (links ?? []).filter((l) => l.url && l.url.trim());
  if (valid.length === 0) return null;

  const baseCls =
    variant === 'dark'
      ? 'border-gold/25 bg-espresso-deep/60 text-ivory/80 hover:border-brand-light hover:bg-brand hover:text-ivory'
      : 'border-stone-border bg-white text-espresso hover:border-brand hover:bg-brand hover:text-ivory';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {valid.map((link, idx) => (
        <a
          key={`${link.platform}-${idx}`}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.label || link.platform}
          className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] tracking-wide transition ${baseCls}`}
        >
          {renderSocialIcon(link.platform)}
          <span>{link.label || link.platform}</span>
        </a>
      ))}
    </div>
  );
}
