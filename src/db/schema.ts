import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';

// Better-auth tables (generated schema)
export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    name: text('name'),
    firstName: text('first_name'),
    lastName: text('last_name'),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    isAdmin: boolean('is_admin').notNull().default(false),
    isConfirmed: boolean('is_confirmed').notNull().default(false),
  },
  (table) => [index('user_email_idx').on(table.email)],
);

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_user_id_idx').on(table.userId), index('session_token_idx').on(table.token)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique('account_provider_account_idx').on(table.providerId, table.accountId),
    index('account_user_id_idx').on(table.userId),
  ],
);

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier), index('verification_value_idx').on(table.value)],
);

// App-specific tables
export const event = pgTable(
  'event',
  {
    id: text('id').primaryKey(),
    date: date('date', { mode: 'string' }).notNull(),
    restaurant: text('restaurant').notNull(),
    totalCost: numeric('total_cost', { precision: 10, scale: 2, mode: 'string' }),
    pickedByUserId: text('picked_by_user_id').references(() => user.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check('event_total_cost_positive', sql`${table.totalCost} IS NULL OR ${table.totalCost} > 0`),
    index('event_picked_by_user_id_idx').on(table.pickedByUserId),
  ],
);

export const rating = pgTable(
  'rating',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    eventId: text('event_id')
      .notNull()
      .references(() => event.id, { onDelete: 'cascade' }),
    legacyScore: smallint('legacy_score'),
    foodScore: smallint('food_score'),
    ambienceScore: smallint('ambience_score'),
    pricePerformanceScore: smallint('price_performance_score'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique('rating_user_event_idx').on(table.userId, table.eventId),
    index('rating_event_id_idx').on(table.eventId),
    check('rating_legacy_score_range', sql`${table.legacyScore} IS NULL OR (${table.legacyScore} BETWEEN 1 AND 5)`),
    check('rating_food_score_range', sql`${table.foodScore} IS NULL OR (${table.foodScore} BETWEEN 1 AND 5)`),
    check('rating_ambience_score_range', sql`${table.ambienceScore} IS NULL OR (${table.ambienceScore} BETWEEN 1 AND 5)`),
    check(
      'rating_price_performance_score_range',
      sql`${table.pricePerformanceScore} IS NULL OR (${table.pricePerformanceScore} BETWEEN 1 AND 5)`,
    ),
  ],
);

export const eventAssignment = pgTable(
  'event_assignment',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    eventId: text('event_id')
      .notNull()
      .references(() => event.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    assignedBy: text('assigned_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
  },
  (table) => [
    unique('event_assignment_user_event_idx').on(table.userId, table.eventId),
    index('event_assignment_event_id_idx').on(table.eventId),
    index('event_assignment_user_id_idx').on(table.userId),
  ],
);

// One installed app (phone, browser) that agreed to push messages. The endpoint is the push service's address for
// it; p256dh and auth encrypt the messages. A person may have several.
export const pushSubscription = pgTable(
  'push_subscription',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('push_subscription_user_id_idx').on(table.userId)],
);

// A year whose ratings an admin made public before it ended. Only years that are still running need a row: once a
// year is over its ratings are public anyway. A release cannot be taken back, so rows are only ever inserted.
export const yearRelease = pgTable('year_release', {
  year: integer('year').primaryKey(),
  releasedAt: timestamp('released_at').notNull().defaultNow(),
  releasedBy: text('released_by').references(() => user.id, { onDelete: 'set null' }),
});

// Relations
// `sessions`, `accounts` and their inverses exist for better-auth: with native joins enabled (see `src/lib/auth.ts`)
// it loads a session together with its user in one query instead of two, and links OAuth accounts the same way.
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  ratings: many(rating),
  assignments: many(eventAssignment, { relationName: 'assignedUser' }),
  assignedBy: many(eventAssignment, { relationName: 'assignedByUser' }),
  pickedEvents: many(event, { relationName: 'pickedByUser' }),
  yearReleases: many(yearRelease),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const eventRelations = relations(event, ({ many, one }) => ({
  ratings: many(rating),
  assignments: many(eventAssignment),
  pickedByUser: one(user, {
    fields: [event.pickedByUserId],
    references: [user.id],
    relationName: 'pickedByUser',
  }),
}));

export const ratingRelations = relations(rating, ({ one }) => ({
  event: one(event, {
    fields: [rating.eventId],
    references: [event.id],
  }),
  user: one(user, {
    fields: [rating.userId],
    references: [user.id],
  }),
}));

export const eventAssignmentRelations = relations(eventAssignment, ({ one }) => ({
  event: one(event, {
    fields: [eventAssignment.eventId],
    references: [event.id],
  }),
  user: one(user, {
    fields: [eventAssignment.userId],
    references: [user.id],
    relationName: 'assignedUser',
  }),
  assignedByUser: one(user, {
    fields: [eventAssignment.assignedBy],
    references: [user.id],
    relationName: 'assignedByUser',
  }),
}));

export const yearReleaseRelations = relations(yearRelease, ({ one }) => ({
  releasedByUser: one(user, {
    fields: [yearRelease.releasedBy],
    references: [user.id],
  }),
}));
