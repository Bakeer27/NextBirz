"use client";

import { Theme } from "@radix-ui/themes";

export function UIProvider({ children }: { children: React.ReactNode }) {
  return <Theme>{children}</Theme>;
}
