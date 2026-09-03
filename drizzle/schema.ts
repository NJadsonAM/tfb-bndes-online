import { double, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const tfbRates = mysqlTable("tfb_rates", {
  id: int("id").autoincrement().primaryKey(),
  tfb36_30: double("tfb36_30").notNull(),
  tfb60_30: double("tfb60_30").notNull(),
  tfb84_30: double("tfb84_30").notNull(),
  tfb120_30: double("tfb120_30").notNull(),
  tfb36_90: double("tfb36_90").notNull(),
  tfb60_90: double("tfb60_90").notNull(),
  tfb84_90: double("tfb84_90").notNull(),
  tfb120_90: double("tfb120_90").notNull(),
  quoteDate: varchar("quoteDate", { length: 16 }).notNull(),
  sourceUrl: varchar("sourceUrl", { length: 512 }).notNull(),
  synchronizedAt: timestamp("synchronizedAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  selicRate: double("selic_rate").notNull(),
  selicQuoteDate: varchar("selic_quote_date", { length: 16 }).notNull(),
  selicSourceUrl: varchar("selic_source_url", { length: 512 }).notNull(),
});

export type TfbRates = typeof tfbRates.$inferSelect;

// TODO: Add your tables here