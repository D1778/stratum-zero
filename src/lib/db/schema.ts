import { sql } from "drizzle-orm";
import type { Question } from "../game/question";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

const time = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => time("created_at").notNull().defaultNow();
const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
const levelCheck = (level: AnyPgColumn) => sql`${level} between 1 and 3`;

export const questionType = pgEnum("question_type", [
  "mcq",
  "output_prediction",
  "debugging",
  "case_study",
]);
export const questionStatus = pgEnum("question_status", ["draft", "published", "retired"]);
export const category = pgEnum("question_category", [
  "tech_gk",
  "current_affairs",
  "concepts",
  "output",
  "debug",
  "case_study",
]);
export const sprintStatus = pgEnum("sprint_status", [
  "active",
  "completed",
  "collapsed",
  "abandoned",
]);
export const badgeTier = pgEnum("badge_tier", ["bronze", "silver", "gold"]);
export const difficulty = pgEnum("minigame_difficulty", ["easy", "medium", "hard"]);
export const gameKey = pgEnum("game_key", ["binary-blitz", "bug-smash", "type-sprint"]);
export type Answer = { optionIndex: number } | { line: number };

export const profiles = pgTable(
  "profiles",
  {
    userId: userId().primaryKey(),
    displayName: text("display_name").notNull(),
    selectedLevel: smallint("selected_level").notNull().default(1),
    totalPoints: integer("total_points").notNull().default(0),
    soundEnabled: boolean("sound_enabled").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    check("profile_level", levelCheck(t.selectedLevel)),
    check("profile_points", sql`${t.totalPoints} >= 0`),
  ],
);

export const questions = pgTable(
  "questions",
  {
    id: text("id").primaryKey(),
    level: smallint("level").notNull(),
    type: questionType("type").notNull(),
    category: category("category").notNull(),
    prompt: text("prompt").notNull(),
    scenario: text("scenario"),
    codeLanguage: text("code_language"),
    codeSource: text("code_source"),
    options: jsonb("options").$type<string[]>(),
    answer: jsonb("answer").$type<Answer>().notNull(),
    explanation: text("explanation").notNull(),
    hint: text("hint"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    status: questionStatus("status").notNull().default("draft"),
    asOf: date("as_of"),
    expiresAt: date("expires_at"),
    createdAt: createdAt(),
    updatedAt: time("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("question_level", levelCheck(t.level)),
    index("questions_selection_idx").on(t.level, t.status, t.category),
  ],
);

export const sprints = pgTable(
  "sprints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: userId(),
    level: smallint("level").notNull(),
    status: sprintStatus("status").notNull().default("active"),
    score: integer("score").notNull().default(0),
    lives: smallint("lives").notNull().default(3),
    correctCount: smallint("correct_count").notNull().default(0),
    streak: smallint("streak").notNull().default(0),
    maxStreak: smallint("max_streak").notNull().default(0),
    hintsUsed: smallint("hints_used").notNull().default(0),
    badgeTier: badgeTier("badge_tier"),
    minigamesWon: smallint("minigames_won").notNull().default(0),
    startedAt: time("started_at").notNull().defaultNow(),
    endedAt: time("ended_at"),
  },
  (t) => [
    check("sprint_level", levelCheck(t.level)),
    check("sprint_lives", sql`${t.lives} between 0 and 3`),
    uniqueIndex("one_active_sprint_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'active'`),
    index("sprint_history_idx").on(t.userId, t.endedAt),
  ],
);

export const sprintItems = pgTable(
  "sprint_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sprintId: uuid("sprint_id")
      .notNull()
      .references(() => sprints.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id),
    optionOrder: jsonb("option_order").$type<number[]>(),
    questionSnapshot: jsonb("question_snapshot").$type<Question>(),
    timeLimitMs: integer("time_limit_ms").notNull(),
    servedAt: time("served_at").notNull().defaultNow(),
    answeredAt: time("answered_at"),
    submission: jsonb("submission").$type<Answer>(),
    isCorrect: boolean("is_correct"),
    timedOut: boolean("timed_out").notNull().default(false),
    hintUsed: boolean("hint_used").notNull().default(false),
    points: integer("points").notNull().default(0),
    timeTakenMs: integer("time_taken_ms"),
  },
  (t) => [
    check("sprint_item_position", sql`${t.position} between 1 and 10`),
    unique("sprint_position").on(t.sprintId, t.position),
  ],
);

export const minigameRuns = pgTable("minigame_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  sprintItemId: uuid("sprint_item_id")
    .notNull()
    .unique()
    .references(() => sprintItems.id, { onDelete: "cascade" }),
  gameKey: gameKey("game_key").notNull(),
  difficulty: difficulty("difficulty").notNull(),
  seed: integer("seed").notNull(),
  startedAt: time("started_at").notNull().defaultNow(),
  finishedAt: time("finished_at"),
  won: boolean("won"),
  data: jsonb("data").$type<Record<string, unknown>>(),
});
export const badges = pgTable("badges", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
});
export const userBadges = pgTable(
  "user_badges",
  {
    userId: userId(),
    badgeKey: text("badge_key")
      .notNull()
      .references(() => badges.key),
    sprintId: uuid("sprint_id")
      .notNull()
      .references(() => sprints.id, { onDelete: "cascade" }),
    earnedAt: time("earned_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeKey] })],
);

// V2 keeps ranked sprint scores separate from practice progress.
export const work = pgTable(
  "studio_work",
  {
    userId: userId(),
    kind: text("kind").notNull(),
    slug: text("slug").notNull(),
    points: integer("points").notNull().default(0),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
    updatedAt: time("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.kind, t.slug] }),
    index("studio_by_task").on(t.kind, t.slug, t.createdAt),
  ],
);
export const attempts = pgTable(
  "code_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    problem: text("problem").notNull(),
    language: text("language").notNull(),
    source: text("source").notNull(),
    verdict: text("verdict").notNull(),
    passed: integer("passed").notNull(),
    total: integer("total").notNull(),
    ms: integer("ms").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("attempt_history").on(t.userId, t.problem, t.createdAt)],
);
export const rooms = pgTable(
  "battle_rooms",
  {
    code: text("code").primaryKey(),
    userId: userId(),
    opponent: text("opponent").references(() => user.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    level: smallint("level").notNull(),
    tasks: jsonb("tasks").$type<string[] | import("../studio/match").Match>().notNull(),
    hostAnswers: jsonb("host_answers").$type<number[]>().notNull().default([]),
    guestAnswers: jsonb("guest_answers").$type<number[]>().notNull().default([]),
    hostScore: integer("host_score").default(0).notNull(),
    guestScore: integer("guest_score").default(0).notNull(),
    createdAt: createdAt(),
    startedAt: time("started_at"),
    endedAt: time("ended_at"),
  },
  (t) => [index("room_lobby").on(t.mode, t.level, t.createdAt)],
);
export const posts = pgTable(
  "studio_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    topic: text("topic").notNull(),
    body: text("body").notNull(),
    parent: uuid("parent").references((): AnyPgColumn => posts.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("topic_feed").on(t.topic, t.createdAt)],
);

export const mentorChats = pgTable(
  "mentor_chats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: userId(),
    title: text("title").notNull(),
    turns: jsonb("turns").$type<import("../studio/coach").CoachTurn[]>().notNull(),
    revision: integer("revision").notNull().default(1),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (table) => [index("mentor_chats_owner_updated").on(table.userId, table.updatedAt)],
);
