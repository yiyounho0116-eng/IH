import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ApiError } from "./openai";

/** For Route Handlers: returns the signed-in user and client, or throws 401. */
export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new ApiError(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  return { supabase, user: data.user };
}
