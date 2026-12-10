// Saves chats to Supabase. Visitors sign in anonymously; Row Level Security
// (supabase/schema.sql) keeps each visitor to their own rows.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const canSave = Boolean(url && key);

let client: SupabaseClient | null = null;
function db() {
  if (!url || !key) throw new Error("Supabase isn't set up.");
  client ??= createClient(url, key);
  return client;
}

async function userId() {
  const supabase = db();
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signedIn, error } = await supabase.auth.signInAnonymously();
  if (error || !signedIn.user) throw error ?? new Error("Anonymous sign-in failed.");
  return signedIn.user.id;
}

export type SavedMessage = {
  sessionId: string;
  name: string;
  role: "user" | "santa";
  content: string;
  mood: string;
};

export async function saveMessages(rows: SavedMessage[]) {
  const user_id = await userId();
  const { error } = await db()
    .from("santa_messages")
    .insert(
      rows.map((r) => ({
        user_id,
        session_id: r.sessionId,
        name: r.name,
        role: r.role,
        content: r.content.slice(0, 4000),
        mood: r.mood,
      })),
    );
  if (error) throw error;
}

export async function deleteMine() {
  const supabase = db();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const { error } = await supabase.from("santa_messages").delete().eq("user_id", data.session.user.id);
  if (error) throw error;
}
