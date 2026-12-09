import { create } from 'zustand';

import type { User } from '@/domain';
import * as authService from '@/services/auth/auth-service';

export type SessionStatus = 'initializing' | 'signedOut' | 'signedIn';

type SessionState = {
  status: SessionStatus;
  needsSetup: boolean;
  user: User | null;

  /** Called once on app launch (before the splash screen hides). */
  initialize: () => Promise<void>;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  completeSetup: (input: authService.AdminSetupInput) => Promise<void>;
};

export const useSession = create<SessionState>((set) => ({
  status: 'initializing',
  needsSetup: false,
  user: null,

  initialize: async () => {
    try {
      const snapshot = await authService.loadSession();
      set({
        status: snapshot.user ? 'signedIn' : 'signedOut',
        needsSetup: snapshot.needsSetup,
        user: snapshot.user,
      });
    } catch (error) {
      console.error('Failed to initialize session', error);
      set({ status: 'signedOut', needsSetup: false, user: null });
    }
  },

  signIn: async (username, password) => {
    const user = await authService.signIn(username, password);
    set({ status: 'signedIn', needsSetup: false, user });
  },

  signOut: async () => {
    await authService.signOut();
    set({ status: 'signedOut', user: null });
  },

  completeSetup: async (input) => {
    const user = await authService.createAdmin(input);
    set({ status: 'signedIn', needsSetup: false, user });
  },
}));
