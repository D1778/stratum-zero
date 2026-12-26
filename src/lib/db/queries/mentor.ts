import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { database } from "../client";
import { mentorChats as chats } from "../schema";
import type { CoachTurn } from "../../studio/coach";

const summary = { id: chats.id, title: chats.title, updatedAt: chats.updatedAt };
const owned = (userId: string, id: string) => and(eq(chats.userId, userId), eq(chats.id, id));

export async function chatList(userId: string) {
  const rows = await database()
    .select(summary)
    .from(chats)
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.updatedAt));
  return rows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() }));
}
export async function readChat(userId: string, id: string) {
  const [row] = await database()
    .select({ turns: chats.turns, revision: chats.revision })
    .from(chats)
    .where(owned(userId, id));
  return row;
}
export async function deleteChat(userId: string, id: string, revision: number) {
  const rows = await database()
    .delete(chats)
    .where(and(owned(userId, id), eq(chats.revision, revision)))
    .returning({ id: chats.id });
  return rows.length === 1;
}
export async function saveTurn(
  userId: string,
  turn: CoachTurn,
  previous?: { id: string; revision: number; turns: CoachTurn[] },
) {
  const db = database();
  // A second tab may have appended to or deleted the chat while Gemini was answering.
  const [row] = previous
    ? await db
        .update(chats)
        .set({
          turns: [...previous.turns, turn],
          updatedAt: new Date(),
          revision: previous.revision + 1,
        })
        .where(and(owned(userId, previous.id), eq(chats.revision, previous.revision)))
        .returning(summary)
    : await db
        .insert(chats)
        .values({
          userId,
          title: Array.from(turn.question.replace(/\s+/g, " ")).slice(0, 72).join(""),
          turns: [turn],
        })
        .returning(summary);
  return row && { ...row, updatedAt: row.updatedAt.toISOString() };
}
