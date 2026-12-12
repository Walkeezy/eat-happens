import { AdminTabs } from '@/components/layout/admin-tabs';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { ListGroup, ListRow } from '@/components/list-group';
import { restaurantHref } from '@/components/restaurant-link';
import { Badge } from '@/components/shadcn/badge';
import { YearReleaseSwitch } from '@/components/year-release-switch';
import { calendarDateOf, calendarYear, displayCalendarDate, todayCalendarDate } from '@/lib/calendar-date';
import { requireAdminPage } from '@/lib/verify-session';
import type { YearReleaseStatus } from '@/lib/year-release';
import { getYearReleaseStatus } from '@/services/year-releases';

const ratingsCount = (count: number) => (count === 1 ? '1 Bewertung' : `${count} Bewertungen`);

/** What the switch says under its label: who released the year, or what still blocks the release. */
function switchDescription(status: YearReleaseStatus): string {
  const { year, release, expectedRatings, givenRatings, planned } = status;

  if (release) {
    const by = release.releasedByName ? ` von ${release.releasedByName}` : '';
    return `Freigegeben am ${displayCalendarDate(calendarDateOf(release.releasedAt))}${by}. Ranglisten und Bewertungen von ${year} sind für alle sichtbar.`;
  }

  const blockers = [
    expectedRatings > givenRatings ? `Es fehlen noch ${ratingsCount(expectedRatings - givenRatings)}.` : null,
    planned.length > 0
      ? `Für ${year} ${planned.length === 1 ? 'ist noch 1 Dinner' : `sind noch ${planned.length} Dinner`} geplant.`
      : null,
  ].filter(Boolean);

  return blockers.length > 0
    ? blockers.join(' ')
    : `Alle Bewertungen sind abgegeben. Macht die Ranglisten und Bewertungen von ${year} schon vor dem 1. Januar für alle sichtbar.`;
}

export default async function ReleasePage() {
  const year = calendarYear(todayCalendarDate());
  // The status does not depend on who is asking, so it loads while the session is being verified.
  const [, status] = await Promise.all([requireAdminPage(), getYearReleaseStatus(year)]);
  const progress = status.expectedRatings === 0 ? 1 : status.givenRatings / status.expectedRatings;

  return (
    <>
      <PageHeader eyebrow="Admin" title="Statistiken" description={`Freigabe ${year}`} />
      <AdminTabs />

      <div className="space-y-8">
        <YearReleaseSwitch
          year={year}
          released={status.release !== null}
          canRelease={status.canRelease}
          description={switchDescription(status)}
        />

        <Section title="Bewertungen">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {status.givenRatings} von {ratingsCount(status.expectedRatings)} abgegeben
            </p>
            <div
              role="progressbar"
              aria-label={`Bewertungen ${year}`}
              aria-valuemin={0}
              aria-valuemax={status.expectedRatings}
              aria-valuenow={status.givenRatings}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>

          {status.missing.length > 0 ? (
            <ListGroup>
              {status.missing.map((row) => (
                <ListRow
                  key={row.eventId}
                  href={restaurantHref(row.eventId)}
                  title={row.restaurant}
                  subtitle={`${displayCalendarDate(row.date)} · fehlt: ${row.people.join(', ')}`}
                  trailing={<Badge variant="secondary">{row.people.length}</Badge>}
                />
              ))}
            </ListGroup>
          ) : null}
        </Section>

        {status.planned.length > 0 ? (
          <Section title="Geplante Dinner" badge={<Badge variant="outline">{status.planned.length}</Badge>}>
            <p className="text-sm text-muted-foreground">
              Solange in {year} noch ein Dinner geplant ist, kann das Jahr nicht freigegeben werden.
            </p>
            <ListGroup>
              {status.planned.map((row) => (
                <ListRow key={row.eventId} title={row.restaurant} subtitle={displayCalendarDate(row.date)} />
              ))}
            </ListGroup>
          </Section>
        ) : null}
      </div>
    </>
  );
}
