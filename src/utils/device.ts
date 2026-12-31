import { useEffect, useState } from 'react';
import type { AppLinkItem } from '../types/dashboard';

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';

function detectDeviceCategory(): DeviceCategory {
  if (typeof window === 'undefined') return 'desktop';

  const width = window.innerWidth;
  const height = window.innerHeight;
  const minDim = Math.min(width, height);

  const coarseOnly =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIpadOsDesktopUa =
    typeof navigator !== 'undefined' &&
    navigator.platform === 'MacIntel' &&
    navigator.maxTouchPoints > 1;
  const isTabletUa = /iPad|Tablet|PlayBook|Silk/i.test(ua) || isIpadOsDesktopUa;
  const isMobileUa = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);

  // Phones (portrait or landscape) and narrow mobile viewports
  if (width < 768 || ((coarseOnly || isMobileUa) && minDim < 520)) {
    return 'mobile';
  }

  // Standard tablet breakpoint (768px-1023px)
  if (width < 1024) {
    return 'tablet';
  }

  // Landscape tablets (e.g., iPad / Android tablets up to 1366px with touch-only pointer)
  if (width <= 1366 && (isTabletUa || coarseOnly)) {
    return 'tablet';
  }

  return 'desktop';
}

export function useDeviceCategory(): DeviceCategory {
  const [device, setDevice] = useState<DeviceCategory>(() => detectDeviceCategory());

  useEffect(() => {
    const update = () => {
      const next = detectDeviceCategory();
      setDevice((prev) => (prev === next ? prev : next));
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return device;
}

export function isButtonHiddenOnDevice(
  item: Pick<AppLinkItem, 'hideOnMobile' | 'hideOnTablet'>,
  device: DeviceCategory
): boolean {
  if (device === 'mobile') return Boolean(item.hideOnMobile);
  if (device === 'tablet') return Boolean(item.hideOnTablet);
  return false;
}

export function getDeviceVisibilityLabel(
  item: Pick<AppLinkItem, 'hideOnMobile' | 'hideOnTablet'>
): string | null {
  const mobile = Boolean(item.hideOnMobile);
  const tablet = Boolean(item.hideOnTablet);
  if (mobile && tablet) return 'Desktop only';
  if (mobile) return 'Hidden on Mobile';
  if (tablet) return 'Hidden on Tablet';
  return null;
}
