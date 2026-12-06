import { createContext, useContext } from "react";

const SessionContext = createContext({ user: null, sessionToken: null });

export const SessionProvider = SessionContext.Provider;
export function useSession() {
  return useContext(SessionContext);
}
