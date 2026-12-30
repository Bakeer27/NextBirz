import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/shared/components/providers/store-provider";
import { TRPCProvider } from "@/trpc/client";
import { ClerkProvider } from "@clerk/nextjs";

export const metadata: Metadata = {
  title: "modular-monolith-example",
  description: "Modular Monolith Next.js 16 + MongoDB + Mongoose + Clerk + tRPC + Pino",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function(){try{var t=localStorage.getItem(\"nextbirz-theme\");var d=t===\"dark\"||((!t||t===\"system\")&&window.matchMedia(\"(prefers-color-scheme: dark)\").matches);document.documentElement.classList.toggle(\"dark\",d);}catch(e){}})();" }} />
      </head>
      <body>
        <StoreProvider>
          <TRPCProvider>
          {children}
        </TRPCProvider>
        </StoreProvider>
      </body>
    </html>
    </ClerkProvider>
  );
}
