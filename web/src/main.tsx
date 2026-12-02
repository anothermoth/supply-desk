import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createApi } from "@sd/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ApiProvider } from "./ApiContext";

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } });
const api = createApi((u, i) => fetch(u, i));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <ApiProvider api={api}><App /></ApiProvider>
    </QueryClientProvider>
  </StrictMode>,
);
