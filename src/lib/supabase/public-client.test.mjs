import { test } from "node:test";
import assert from "node:assert/strict";

test("public roster requests ignore a saved signed-in session", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anonymous-key";

  const savedSession = JSON.stringify({
    access_token: "signed-in-token",
    refresh_token: "refresh-token",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: "user" },
  });
  let storageReads = 0;
  const storage = {
    getItem: () => { storageReads++; return savedSession; },
    setItem: () => {},
    removeItem: () => {},
  };
  globalThis.window = { localStorage: storage };
  globalThis.localStorage = storage;
  let authorization;
  globalThis.fetch = async (_url, options) => {
    authorization = new Headers(options.headers).get("authorization");
    return new Response("[]", { headers: { "content-type": "application/json" } });
  };

  const { publicSupabase } = await import("./public-client.ts");
  const { error } = await publicSupabase.from("player_seasons").select("player_id").eq("team_id", "EDI");

  assert.equal(error, null);
  assert.equal(authorization, "Bearer anonymous-key");
  assert.equal(storageReads, 0);
});
