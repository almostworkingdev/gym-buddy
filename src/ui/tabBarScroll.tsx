import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

/** Hide the tab bar when scrolling down past the first 56px; show it on any clear scroll up or at the top. */
export function nextHidden(prevY: number, y: number, hidden: boolean): boolean {
  if (y <= 0 || y < prevY - 8) return false;
  if (y > prevY + 8 && y > 56) return true;
  return hidden;
}

type Ctx = { hidden: boolean; report: (y: number) => void; show: () => void };
const TabBarScroll = createContext<Ctx | null>(null);

export function TabBarScrollProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const report = useCallback((y: number) => {
    setHidden((h) => nextHidden(lastY.current, y, h));
    lastY.current = y;
  }, []);
  const show = useCallback(() => { lastY.current = 0; setHidden(false); }, []);
  const value = useMemo(() => ({ hidden, report, show }), [hidden, report, show]);
  return <TabBarScroll.Provider value={value}>{children}</TabBarScroll.Provider>;
}

export const useTabBarHidden = () => useContext(TabBarScroll)?.hidden ?? false;
/** Null outside the tab screens, so pushed screens don't move the bar. */
export const useReportScroll = () => useContext(TabBarScroll)?.report ?? null;
export const useShowTabBar = () => useContext(TabBarScroll)?.show ?? (() => {});
