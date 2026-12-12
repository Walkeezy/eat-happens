import { Avatar } from '@/components/avatar';
import { cn } from '@/lib/shadcn-utils';
import { displayName, getInitials } from '@/lib/user';

type StackUser = { id: string; name: string | null; firstName?: string | null; email: string; image?: string | null };

type Props = {
  users: StackUser[];
  max?: number;
  /** When given, guests not in it are dimmed and named as still missing, so who owes stars shows at a glance. */
  ratedUserIds?: ReadonlySet<string>;
  className?: string;
};

export function AvatarStack({ users, max = 5, ratedUserIds, className }: Props) {
  const visible = users.slice(0, max);
  const hidden = users.length - visible.length;

  return (
    <div className={cn('flex items-center -space-x-1', className)}>
      {visible.map((user) => {
        const missing = ratedUserIds !== undefined && !ratedUserIds.has(user.id);

        return (
          <Avatar
            key={user.id}
            src={user.image}
            alt={missing ? `${displayName(user)} (fehlt noch)` : displayName(user)}
            fallback={getInitials(user.name ?? displayName(user))}
            className={cn('size-8 ring-2 ring-card', missing && 'opacity-45 grayscale')}
            fallbackClassName="bg-primary/15 text-[11px] font-semibold text-primary"
          />
        );
      })}
      {hidden > 0 ? (
        <div className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums text-muted-foreground ring-2 ring-card">
          +{hidden}
        </div>
      ) : null}
    </div>
  );
}
