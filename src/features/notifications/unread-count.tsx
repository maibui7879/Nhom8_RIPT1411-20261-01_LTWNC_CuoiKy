"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";

type Count = number | null;
const UnreadCountContext = createContext<
  [Count, Dispatch<SetStateAction<Count>>] | null
>(null);

export function UnreadCountProvider({ children }: { children: ReactNode }) {
  const state = useState<number | null>(null);
  return (
    <UnreadCountContext.Provider value={state}>
      {children}
    </UnreadCountContext.Provider>
  );
}

export function useUnreadCount() {
  const state = useContext(UnreadCountContext);
  if (!state) throw new Error("UnreadCountProvider is required");
  return state;
}
