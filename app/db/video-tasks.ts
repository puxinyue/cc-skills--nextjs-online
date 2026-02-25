import { drizzle } from "drizzle-orm/postgres-js";
import { eq, desc } from "drizzle-orm";
import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import postgres from "postgres";
import { auth } from "app/auth";

// Task state enum
export const taskStateEnum = pgEnum("task_state", [
  "waiting",
  "success",
  "fail",
  "timeout",
]);

// Video tasks table
export const videoTasks = pgTable("video_tasks", {
  id: serial("id").primaryKey(),
  taskId: varchar("task_id", { length: 256 }).unique().notNull(), // Kie.ai task ID
  userEmail: varchar("user_email", { length: 256 }).notNull(),
  model: varchar("model", { length: 256 }).notNull(),
  prompt: text("prompt").notNull(),
  options: jsonb("options").$type<Record<string, unknown>>(),
  state: taskStateEnum("state").notNull().default("waiting"),
  resultUrls: text("result_urls").array(),
  failCode: varchar("fail_code", { length: 256 }),
  failMsg: text("fail_msg"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

let client = postgres(`${process.env.POSTGRES_URL!}?sslmode=require`);
let db = drizzle(client);

/**
 * Ensure video_tasks table exists
 */
async function ensureTableExists() {
  const result = await client`
    SELECT EXISTS (
      SELECT FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name = 'video_tasks'
    );`;

  if (!result[0].exists) {
    await client`
      DO $$
      BEGIN
        CREATE TYPE task_state AS ENUM ('waiting', 'success', 'fail', 'timeout');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `;

    await client`
      CREATE TABLE IF NOT EXISTS "video_tasks" (
        id SERIAL PRIMARY KEY,
        task_id VARCHAR(256) UNIQUE NOT NULL,
        user_email VARCHAR(256) NOT NULL,
        model VARCHAR(256) NOT NULL,
        prompt TEXT NOT NULL,
        options JSONB,
        state task_state NOT NULL DEFAULT 'waiting',
        result_urls TEXT[],
        fail_code VARCHAR(256),
        fail_msg TEXT,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `;

    await client`CREATE INDEX IF NOT EXISTS idx_video_tasks_user_email ON video_tasks(user_email);`;
    await client`CREATE INDEX IF NOT EXISTS idx_video_tasks_state ON video_tasks(state);`;
    await client`CREATE INDEX IF NOT EXISTS idx_video_tasks_created_at ON video_tasks(created_at DESC);`;
  }

  return { videoTasks, db };
}

/**
 * Create a new video task
 */
export async function createVideoTask(data: {
  taskId: string;
  model: string;
  prompt: string;
  options?: Record<string, unknown>;
  state?: "waiting" | "success" | "fail" | "timeout";
}) {
  const { db: drizzleDb } = await ensureTableExists();
  const session = await auth();

  if (!session?.user?.email) {
    throw new Error("Unauthorized");
  }

  await drizzleDb.insert(videoTasks).values({
    taskId: data.taskId,
    userEmail: session.user.email,
    model: data.model,
    prompt: data.prompt,
    options: data.options,
    state: data.state || "waiting",
  });
}

/**
 * Update video task status
 */
export async function updateVideoTask(
  taskId: string,
  data: {
    state?: "waiting" | "success" | "fail" | "timeout";
    resultUrls?: string[];
    failCode?: string | null;
    failMsg?: string | null;
  }
) {
  const { db: drizzleDb } = await ensureTableExists();

  await drizzleDb
    .update(videoTasks)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(videoTasks.taskId, taskId));
}

/**
 * Get user's video tasks
 */
export async function getUserTasks(userEmail: string, limit = 20, offset = 0) {
  const { db: drizzleDb } = await ensureTableExists();

  const tasks = await drizzleDb
    .select()
    .from(videoTasks)
    .where(eq(videoTasks.userEmail, userEmail))
    .orderBy(desc(videoTasks.createdAt))
    .limit(limit)
    .offset(offset);

  return tasks;
}

/**
 * Get a single task by task ID
 */
export async function getTaskById(taskId: string) {
  const { db: drizzleDb } = await ensureTableExists();

  const tasks = await drizzleDb
    .select()
    .from(videoTasks)
    .where(eq(videoTasks.taskId, taskId))
    .limit(1);

  return tasks[0] || null;
}

/**
 * Ensure table and export all functions
 */
export async function ensureVideoTasksTable() {
  await ensureTableExists();
  return {
    videoTasks,
    db,
    createVideoTask,
    updateVideoTask,
    getUserTasks,
    getTaskById,
  };
}
