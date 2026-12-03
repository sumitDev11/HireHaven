import { createClient } from "redis";

// Stores password-reset tokens. Uses Redis when Redis_url is set and reachable;
// otherwise keeps them in this process's memory (fine for a single local
// instance; tokens are lost if the service restarts).

type RedisClient = ReturnType<typeof createClient>;

let redis: RedisClient | null = null;
const memory = new Map<string, { value: string; expiresAt: number }>();

export async function initResetStore() {
  if (!process.env.Redis_url) {
    console.log("[reset-store] no Redis_url set, using in-memory store");
    return;
  }

  const client = createClient({
    url: process.env.Redis_url,
    // Don't retry forever against a host that doesn't exist.
    socket: { reconnectStrategy: (retries) => (retries > 3 ? false : 1000) },
  });
  client.on("error", () => {});

  try {
    await client.connect();
    redis = client;
    console.log("connected to redis");
  } catch (error: any) {
    console.log(
      `[reset-store] Redis unavailable (${error?.code || error?.message}), using in-memory store`
    );
    redis = null;
  }
}

export async function setToken(key: string, value: string, ttlSeconds: number) {
  if (redis?.isReady) {
    await redis.set(key, value, { EX: ttlSeconds });
    return;
  }
  memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function getToken(key: string): Promise<string | null> {
  if (redis?.isReady) return await redis.get(key);
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.value;
}

export async function deleteToken(key: string) {
  if (redis?.isReady) {
    await redis.del(key);
    return;
  }
  memory.delete(key);
}
