import type { DashboardState } from '../types/dashboard.ts';

// Safe initial state. Real ward links can be added by an administrator.
export function createDefaultDashboardState(): DashboardState {
  return {
    version: 1,
    settings: {
      wardName: 'Ward 208 CCU',
      stationSubtitle: 'Cardiac Care Unit',
      density: 'comfortable',
      theme: 'system',
      showUrls: false,
      openInNewTab: true,
    },
    categories: [{ id: 'general', name: 'General', order: 0 }],
    buttons: [],
  };
}
