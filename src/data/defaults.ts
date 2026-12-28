import type { DashboardState } from '../types/dashboard.ts';
import { createDefaultTelephoneDirectory } from './telephoneDirectoryDefaults.ts';

// Safe initial state. Real ward links can be added by an administrator.
export function createDefaultDashboardState(): DashboardState {
  return {
    version: 1,
    settings: {
      wardName: '208 CCU Nursing Dashboard',
      stationSubtitle: 'Ward 208 · Cardiac Care Unit',
      density: 'comfortable',
      theme: 'system',
      showUrls: false,
      openInNewTab: false,
    },
    categories: [{ id: 'general', name: 'General', order: 0 }],
    buttons: [],
    telephoneDirectory: createDefaultTelephoneDirectory(),
    quickLinks: [],
  };
}
