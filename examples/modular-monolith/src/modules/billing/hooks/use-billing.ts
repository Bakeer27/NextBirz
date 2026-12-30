"use client";

import { useQuery } from "@tanstack/react-query";

export function useBilling() {
  return useQuery({
    queryKey: ["billing"],
    queryFn: async () => {
      const response = await fetch("/api/billing");
      if (!response.ok) throw new Error("Failed to fetch billing");
      return response.json();
    },
  });
}
