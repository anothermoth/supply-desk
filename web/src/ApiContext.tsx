import type { Api } from "@sd/core";
import { createContext, useContext, type ReactNode } from "react";

const Ctx = createContext<Api | null>(null);
export const ApiProvider = ({ api, children }: { api: Api; children: ReactNode }) => <Ctx.Provider value={api}>{children}</Ctx.Provider>;
export function useApi(): Api {
  const api = useContext(Ctx);
  if (!api) throw new Error("ApiProvider is missing");
  return api;
}
