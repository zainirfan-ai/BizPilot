"use client";

import { useQuery } from "@tanstack/react-query";
import type { ApiResponse, CurrencyCode, Profile } from "@/types/database";

export function useProfile() {
  const query = useQuery<Profile>({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile");
      const json = (await res.json()) as ApiResponse<Profile>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load profile");
      }
      return json.data;
    },
  });

  const currency: CurrencyCode = query.data?.currency ?? "PKR";

  return {
    ...query,
    profile: query.data ?? null,
    currency,
  };
}
