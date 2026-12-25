"use client";

import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ApiResponse, CurrencyCode, Profile } from "@/types/database";

export const InitialProfileContext = createContext<Profile | null>(null);

export function useProfile() {
  const initialProfile = useContext(InitialProfileContext);
  const query = useQuery<Profile>({
    queryKey: ["profile"],
    initialData: initialProfile ?? undefined,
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
