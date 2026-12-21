import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

export type ScrollState = { anchor: number | null; hidden: boolean };

/**
 * One scroll report. `anchor` is where the scroll last turned around, so slow scrolls add up:
 * hide after 8px down (once past the first 56px), show after 8px up or at the top.
 * A null anchor (just came back to the tab) only records where the list is.
 */
export function scrollStep({ anchor, hidden }: ScrollState, y: number): ScrollState {
  if (y <= 0) return { anchor: 0, hidden: false };
  if (anchor === null) return { anchor: y, hidden };
  if (hidden) return y < anchor - 8 ? { anchor: y, hidden: false } : { anchor: Math.max(anchor, y), hidden };
  return y > anchor + 8 && y > 56 ? { anchor: y, hidden: true } : { anchor: Math.min(anchor, y), hidden };
}

type Ctx = { hidden: boolean; report: (y: number) => void; show: () => void };
const TabBarScroll = createContext<Ctx | null>(null);

export function TabBarScrollProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const scroll = useRef<ScrollState>({ anchor: 0, hidden: false });
  const report = useCallback((y: number) => {
    scroll.current = scrollStep(scroll.current, y);
    setHidden(scroll.current.hidden);
  }, []);
  const show = useCallback(() => { scroll.current = { anchor: null, hidden: false }; setHidden(false); }, []);
  const value = useMemo(() => ({ hidden, report, show }), [hidden, report, show]);
  return <TabBarScroll.Provider value={value}>{children}</TabBarScroll.Provider>;
}

export const useTabBarHidden = () => useContext(TabBarScroll)?.hidden ?? false;
/** Null outside the tab screens, so pushed screens don't move the bar. */
export const useReportScroll = () => useContext(TabBarScroll)?.report ?? null;
export const useShowTabBar = () => useContext(TabBarScroll)?.show ?? (() => {});
