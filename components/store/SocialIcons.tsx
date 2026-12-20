import { SOCIAL, type SocialLink } from '@/lib/config';

const LABEL = { instagram: 'Instagram', tiktok: 'TikTok' } as const;

/** Brand glyphs (the Material icon font has no Instagram/TikTok). Drawn in currentColor. */
export function SocialGlyph({ network, className = 'w-5 h-5' }: { network: SocialLink['network']; className?: string }) {
  if (network === 'tiktok')
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={className}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.3" />
      <circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Round icon buttons. */
export function SocialIconRow({ links = [...SOCIAL.store, ...SOCIAL.founder], className = '' }: { links?: readonly SocialLink[]; className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${LABEL[l.network]} ${l.handle}`}
          title={`${LABEL[l.network]} ${l.handle}`}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant text-on-surface hover:text-primary hover:border-primary transition-colors duration-state-change"
        >
          <SocialGlyph network={l.network} />
        </a>
      ))}
    </div>
  );
}

/** Icon + handle, one per line (footer column). */
export function SocialList({ links, className = '' }: { links: readonly SocialLink[]; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 text-body-md text-on-surface-variant hover:text-primary"
        >
          <SocialGlyph network={l.network} className="w-[18px] h-[18px] shrink-0" />
          <span>
            {LABEL[l.network]} <span className="text-body-sm">{l.handle}</span>
          </span>
        </a>
      ))}
    </div>
  );
}
