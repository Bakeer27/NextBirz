import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "@radix-ui/themes/styles.css";
import { UIProvider } from "@/presentation/providers/ui-provider";
import { StoreProvider } from "@/presentation/providers/store-provider";

export const metadata: Metadata = {
  title: "clean-architecture-example",
  description: "Clean Architecture Next.js 16 + SQLite + Drizzle ORM + Auth.js + CSS Modules",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function(){try{var t=localStorage.getItem(\"nextbirz-theme\");var d=t===\"dark\"||((!t||t===\"system\")&&window.matchMedia(\"(prefers-color-scheme: dark)\").matches);document.documentElement.classList.toggle(\"dark\",d);}catch(e){}})();" }} />
      </head>
      <body>
        <UIProvider>
          <StoreProvider>
          {children}
        </StoreProvider>
        </UIProvider>
      </body>
    </html>
  );
}
