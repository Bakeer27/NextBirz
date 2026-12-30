import type { NextBirzConfig } from "@nextbirz/config";
import { toImportPath, type ResolvedPaths } from "@nextbirz/architecture";
import { createEmptyContribution, type IntegrationContribution } from "./types.js";

export function contributeStateFormsApi(
  config: NextBirzConfig,
  resolved: ResolvedPaths,
): IntegrationContribution {
  const out = createEmptyContribution();
  const isTs = config.project.language === "typescript";
  const ext = resolved.ext;
  const jsxExt = resolved.jsxExt;
  const storeDir = resolved.dirs.store;
  const providersDir = resolved.dirs.providers;
  const providersImport = toImportPath(resolved, resolved.importDirs.providers);
  const storeImport = toImportPath(resolved, resolved.importDirs.store);
  const appDir = resolved.dirs.app;
  const apiClientDir = resolved.dirs.apiClient;

  // === Client State ===
  if (config.stateManagement.client === "zustand") {
    out.dependencies["zustand"] = "^5.0.3";
    out.files[`${storeDir}/app-store.${ext}`] = isTs
      ? `import { create } from "zustand";

export interface AppState {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
`
      : `import { create } from "zustand";

export const useAppStore = create((set) => ({
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
`;
  } else if (config.stateManagement.client === "redux-toolkit") {
    out.dependencies["@reduxjs/toolkit"] = "^2.6.1";
    out.dependencies["react-redux"] = "^9.2.0";

    out.files[`${storeDir}/store.${ext}`] = `import { configureStore, createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  initialState: { sidebarOpen: true },
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
  },
});

export const { toggleSidebar } = uiSlice.actions;

export function makeStore() {
  return configureStore({
    reducer: {
      ui: uiSlice.reducer,
    },
  });
}
${
  isTs
    ? `
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
`
    : ""
}`;

    out.files[`${providersDir}/store-provider.${jsxExt}`] = `"use client";

import { useState } from "react";
import { Provider } from "react-redux";
import { makeStore } from "${storeImport}/store";

export function StoreProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  const [store] = useState(() => makeStore());
  return <Provider store={store}>{children}</Provider>;
}
`;
    out.layoutProviders.push({
      importName: "StoreProvider",
      importPath: `${providersImport}/store-provider`,
      wrapOrder: 30,
    });
  } else if (config.stateManagement.client === "jotai") {
    out.dependencies["jotai"] = "^2.12.2";
    out.files[`${storeDir}/atoms.${ext}`] = `import { atom } from "jotai";

export const sidebarOpenAtom = atom(true);
`;
    out.files[`${providersDir}/store-provider.${jsxExt}`] = `"use client";

import { Provider } from "jotai";

export function StoreProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  return <Provider>{children}</Provider>;
}
`;
    out.layoutProviders.push({
      importName: "StoreProvider",
      importPath: `${providersImport}/store-provider`,
      wrapOrder: 30,
    });
  } else if (config.stateManagement.client === "react-context") {
    out.files[`${providersDir}/app-context.${jsxExt}`] = `"use client";

import { createContext, useContext, useState } from "react";
${
  isTs
    ? `
interface AppContextValue {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}
`
    : ""
}
const AppContext = createContext${isTs ? "<AppContextValue | null>" : ""}(null);

export function AppContextProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  return (
    <AppContext.Provider value={{ sidebarOpen, toggleSidebar }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside AppContextProvider");
  return ctx;
}
`;
    out.layoutProviders.push({
      importName: "AppContextProvider",
      importPath: `${providersImport}/app-context`,
      wrapOrder: 30,
    });
  }

  // === Server State ===
  const hasTrpc = config.api.paradigms.includes("trpc");
  if (config.stateManagement.server === "tanstack-query" && !hasTrpc) {
    out.dependencies["@tanstack/react-query"] = "^5.69.0";
    out.files[`${providersDir}/query-provider.${jsxExt}`] = `"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function QueryProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
`;
    out.layoutProviders.push({
      importName: "QueryProvider",
      importPath: `${providersImport}/query-provider`,
      wrapOrder: 40,
    });
  } else if (config.stateManagement.server === "swr") {
    out.dependencies["swr"] = "^2.3.3";
    out.files[`${providersDir}/swr-provider.${jsxExt}`] = `"use client";

import { SWRConfig } from "swr";

const fetcher = (url${isTs ? ": string" : ""}) => fetch(url).then((res) => res.json());

export function SwrProvider({ children }${isTs ? ": { children: React.ReactNode }" : ""}) {
  return <SWRConfig value={{ fetcher }}>{children}</SWRConfig>;
}
`;
    out.layoutProviders.push({
      importName: "SwrProvider",
      importPath: `${providersImport}/swr-provider`,
      wrapOrder: 40,
    });
  }

  // === Forms & Validation ===
  if (config.forms.library === "react-hook-form") {
    out.dependencies["react-hook-form"] = "^7.54.2";
    if (config.forms.validation !== "none") {
      out.dependencies["@hookform/resolvers"] = "^4.1.3";
    }
  } else if (config.forms.library === "tanstack-form") {
    out.dependencies["@tanstack/react-form"] = "^1.0.5";
  }

  if (config.forms.validation === "zod" || hasTrpc) {
    out.dependencies["zod"] = "^4.6.6";
  } else if (config.forms.validation === "valibot") {
    out.dependencies["valibot"] = "^1.0.0";
  } else if (config.forms.validation === "yup") {
    out.dependencies["yup"] = "^1.6.1";
  }

  // === API Paradigms ===
  if (config.api.paradigms.includes("route-handlers")) {
    out.files[`${appDir}/api/health/route.${ext}`] = `import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}
`;
  }

  if (config.api.paradigms.includes("server-actions")) {
    const hasAuth = config.authentication.provider !== "none";
    const authImport = toImportPath(resolved, resolved.importDirs.auth);
    const authGuardImport = hasAuth ? `import { requireAuth } from "${authImport}/guard";\n` : "";
    const authGuardCall = hasAuth ? `  const actor = await requireAuth();\n` : "";

    if (config.forms.validation === "zod") {
      out.files[`${resolved.dirs.actions}/health.action.${ext}`] = `"use server";

import { z } from "zod";
${authGuardImport}
const pingInputSchema = z.object({
  echo: z.string().trim().max(100).optional(),
}).optional();

export async function pingServerAction(input${isTs ? "?: { echo?: string }" : ""}) {
${authGuardCall}  const parsed = pingInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Invalid input payload");
  }
  return {
    ok: true,
    echo: parsed.data?.echo ?? "pong",
    ${hasAuth ? "userId: actor.userId,\n    " : ""}timestamp: new Date().toISOString(),
  };
}
`;
    } else {
      out.files[`${resolved.dirs.actions}/health.action.${ext}`] = `"use server";
${authGuardImport}
export async function pingServerAction(input${isTs ? "?: { echo?: string }" : ""}) {
${authGuardCall}  if (input !== undefined && (typeof input !== "object" || input === null)) {
    throw new Error("Invalid input payload");
  }
  const echo = typeof input?.echo === "string" ? input.echo.trim().slice(0, 100) : "pong";
  return {
    ok: true,
    echo,
    ${hasAuth ? "userId: actor.userId,\n    " : ""}timestamp: new Date().toISOString(),
  };
}
`;
    }
  }

  if (hasTrpc) {
    out.dependencies["@trpc/server"] = "^11.0.0";
    out.dependencies["@trpc/client"] = "^11.0.0";
    out.dependencies["@trpc/tanstack-react-query"] = "^11.0.0";
    out.dependencies["@tanstack/react-query"] = "^5.69.0";
    out.dependencies["superjson"] = "^2.2.2";
    out.dependencies["zod"] = "^4.6.6";

    const trpcDir = resolved.srcRoot ? `${resolved.srcRoot}/trpc` : "trpc";
    const trpcImport = `${resolved.aliasPrefix}trpc`;

    out.files[`${trpcDir}/init.ts`] = `import { initTRPC } from "@trpc/server";
import { cache } from "react";
import superjson from "superjson";

export const createTRPCContext = cache(async () => {
  return { timestamp: Date.now() };
});

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;
`;

    out.files[`${trpcDir}/routers/_app.ts`] = `import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../init";

export const appRouter = createTRPCRouter({
  health: publicProcedure
    .input(z.object({ echo: z.string().optional() }).optional())
    .query(({ input }) => ({
      status: "ok",
      echo: input?.echo ?? "pong",
    })),
});

export type AppRouter = typeof appRouter;
`;

    out.files[`${appDir}/api/trpc/[trpc]/route.ts`] = `import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "${trpcImport}/routers/_app";
import { createTRPCContext } from "${trpcImport}/init";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: createTRPCContext,
  });

export { handler as GET, handler as POST };
`;

    out.files[`${trpcDir}/client.tsx`] = `"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import superjson from "superjson";
import type { AppRouter } from "./routers/_app";

export const { TRPCProvider: BaseTRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

function getBaseUrl() {
  if (typeof window !== "undefined") return "";
  return \`http://localhost:\${process.env.PORT ?? 3000}\`;
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30 * 1000 } },
      }),
  );

  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          transformer: superjson,
          url: \`\${getBaseUrl()}/api/trpc\`,
        }),
      ],
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <BaseTRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </BaseTRPCProvider>
    </QueryClientProvider>
  );
}
`;

    out.layoutProviders.push({
      importName: "TRPCProvider",
      importPath: `${trpcImport}/client`,
      wrapOrder: 40,
    });
  }

  // === HTTP / API Clients ===
  const needsRestClient =
    config.api.paradigms.includes("rest-client") ||
    config.api.paradigms.includes("external-backend") ||
    config.api.client === "axios";

  if (config.api.paradigms.includes("external-backend")) {
    out.envVars.push({
      key: "NEXT_PUBLIC_API_BASE_URL",
      value: "http://localhost:4000/api",
      comment: "External backend API base URL",
    });
  }

  if (config.api.client === "axios") {
    out.dependencies["axios"] = "^1.8.4";
    out.files[`${apiClientDir}/http-client.${ext}`] = `import axios from "axios";

export const httpClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15_000,
});
`;
  } else if (needsRestClient || config.api.client === "fetch") {
    out.files[`${apiClientDir}/http-client.${ext}`] = isTs
      ? `export interface HttpRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export async function httpRequest<TResponse>(
  path: string,
  options: HttpRequestOptions = {},
): Promise<TResponse> {
  const { body, headers, ...rest } = options;
  const response = await fetch(\`\${BASE_URL}\${path}\`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(\`HTTP \${response.status}: \${response.statusText}\`);
  }

  return (await response.json()) as TResponse;
}
`
      : `const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export async function httpRequest(path, options = {}) {
  const { body, headers, ...rest } = options;
  const response = await fetch(\`\${BASE_URL}\${path}\`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(\`HTTP \${response.status}: \${response.statusText}\`);
  }

  return response.json();
}
`;
  }

  if (config.api.paradigms.includes("graphql-client")) {
    out.dependencies["graphql-request"] = "^7.1.2";
    out.dependencies["graphql"] = "^16.10.0";
    out.envVars.push({
      key: "NEXT_PUBLIC_GRAPHQL_URL",
      value: "http://localhost:4000/graphql",
      comment: "GraphQL API endpoint",
    });
    out.files[`${apiClientDir}/graphql-client.${ext}`] = `import { GraphQLClient } from "graphql-request";

export const graphqlClient = new GraphQLClient(
  process.env.NEXT_PUBLIC_GRAPHQL_URL ?? "http://localhost:4000/graphql",
);
`;
  }

  return out;
}
