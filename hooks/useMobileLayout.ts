"use client";

import { useState, useEffect } from 'react';

/**
 * Tracks whether the viewport is below a mobile breakpoint.
 * Defaults to 767px. Re-evaluates on window resize.
 */
export function useMobileLayout(breakpoint = 767): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < breakpoint);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [breakpoint]);

  return isMobile;
}

export default useMobileLayout;
