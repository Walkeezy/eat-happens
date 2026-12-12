# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A closed group of six friends (Nino, Kevin, Marc, Jan, Adrian, Remo) who go out for dinner together once a month. Everyone signs in with Google; an admin confirms new accounts before they can use the app. Admins also manage users and dinners.

The app is used in two situations:

- **Afterwards, on the phone:** a few days after the dinner, often prompted by a push reminder (3 and 7 days later), each person rates the evening.
- **At the table:** during or right after dinner, with the group, to record the bill, check who picks next, or pull up the standings as a talking point.

## Product Purpose

Eat Happens turns the monthly dinner into a running competition. Each person rates every restaurant they attended on food, ambience and value for money (1–5 each). The app aggregates the ratings into rankings per year and overall, plus statistics on cost and on who disagrees with whom.

Success means the ranking is trustworthy and fun to argue about: everyone rates every dinner, so at the end of the year it is clear which restaurant won and how each person rated it.

## Positioning

This is not a public review platform. It belongs to one fixed group of friends, has their own ritual built in (a fixed picking rotation, including make-up turns for anyone who was skipped), and settles their own question: which of *our* dinners was the best. The numbers matter because everyone in the room knows each other's taste.

## Operating Context

- Installed as a PWA on phones (standalone, portrait), with a bottom navigation; also usable in a desktop browser.
- Push reminders bring people back to rate; on iPhones they only arrive when the app is added to the home screen.
- One dinner = one event: date, restaurant, optional total bill in CHF, who picked it, and a guest list (assignments). The bill split per person comes from the guest list.
- Monthly cadence, so most visits are short and focused: rate one dinner, or look something up.

## Capabilities and Constraints

- Screens: home (next picker, rate-last-dinner and push banners), dinners (events), restaurants with detail pages, statistics (year rankings, top lists, cost vs. rating, disagreement, per-person tables), user admin, login and pending-confirmation.
- Ratings: three categories, 1–5 stars each. Older ratings carry a single legacy score from before the categories existed; both have to keep making sense in rankings.
- The picking rotation is a fixed order maintained in code, not in the database.
- Language: German in Swiss spelling (no ß, e.g. "Gemäss"), `de-CH` formats, currency CHF.
- Stack: Next.js (App Router), React, Tailwind CSS with shadcn/ui, Drizzle with PostgreSQL, better-auth with Google OAuth, deployed on Vercel.

## Brand Commitments

- Name: **Eat Happens**, a pun, and the voice should live up to it.
- Voice: casual and playful, written among friends; jokes and a bit of cheek are welcome as long as the task stays clear (rating, cost, who picks next).
- Existing assets: the app logo component (`src/components/logo.tsx`) and the PWA icons in `public/`.

## Evidence on Hand

- Real data lives in the production database: past dinners, bills and ratings of the group. No screenshots, testimonials or marketing material exist, and none should be invented.
- App icons: `public/icon-192x192.png`, `public/icon-512x512.png`, `public/apple-touch-icon.png`.

## Product Principles

1. **The ranking is the point.** Every screen should feed it (get everyone to rate) or let people enjoy it (standings, comparisons, disagreements).
2. **Rating takes seconds.** Arriving from a reminder, a person should rate the last dinner without searching for it.
3. **Made for this group.** Names, faces, the rotation and their own history beat generic restaurant-app features.
4. **Fun, not homework.** The tone is playful and the numbers invite debate; nothing should feel like filling in a form.
