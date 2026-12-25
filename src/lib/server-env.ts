import "server-only";

export const serverEnv = {
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY?.trim() || undefined,
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini",
};
