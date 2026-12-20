import { Icon } from '@/components/ui/Icon';

/** How long a lens lasts once opened — shown on cards, brand pages and the product page. */
export const DURATION_NOTE: Record<string, string> = {
  Monthly: 'Replace every month after opening',
  Yearly: 'Lasts up to 12 months after opening',
};

export function DurationBadge({ duration, size = 'sm', className = '' }: { duration: string; size?: 'sm' | 'lg'; className?: string }) {
  if (!duration) return null;
  if (size === 'lg') {
    return (
      <div className={`inline-flex items-center gap-3 px-4 py-2.5 border border-primary bg-surface-container rounded-sm ${className}`}>
        <Icon name="event_repeat" className="text-headline-sm text-primary" />
        <div className="flex flex-col leading-tight">
          <span className="text-label-lg uppercase tracking-wider text-primary">{duration} Lenses</span>
          {DURATION_NOTE[duration] && <span className="text-body-sm text-on-surface-variant">{DURATION_NOTE[duration]}</span>}
        </div>
      </div>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-primary text-on-primary text-label-md uppercase tracking-wider ${className}`}
    >
      <Icon name="event_repeat" className="text-body-md" />
      {duration}
    </span>
  );
}
