import type { AppTab } from '../components/layout/BottomNav';

export interface BackNavigationState {
  onboardingRequired: boolean;
  registeredOverlayCount: number;
  settingsOpen: boolean;
  mealModalOpen: boolean;
  hasNonDefaultSubTab: boolean;
  activeTab: AppTab;
  lastRootBackPressMs: number | null;
  nowMs: number;
  exitConfirmWindowMs?: number;
}

export type BackActionResult =
  | { action: 'MINIMIZE_APP' }
  | { action: 'POP_OVERLAY' }
  | { action: 'CLOSE_SETTINGS' }
  | { action: 'CLOSE_MEAL_MODAL' }
  | { action: 'RESET_SUBTAB' }
  | { action: 'GO_COCKPIT' }
  | { action: 'PROMPT_EXIT'; nextLastRootBackPressMs: number };

const DEFAULT_EXIT_CONFIRM_WINDOW_MS = 2000;

/**
 * Resolves the deterministic native Android back-button / gesture action
 * according to modal/overlay stack, sub-tabs, root tabs, and double-back exit.
 */
export function resolveBackAction(state: BackNavigationState): BackActionResult {
  if (state.onboardingRequired) {
    return { action: 'MINIMIZE_APP' };
  }
  if (state.registeredOverlayCount > 0) {
    return { action: 'POP_OVERLAY' };
  }
  if (state.settingsOpen) {
    return { action: 'CLOSE_SETTINGS' };
  }
  if (state.mealModalOpen) {
    return { action: 'CLOSE_MEAL_MODAL' };
  }
  if (state.hasNonDefaultSubTab) {
    return { action: 'RESET_SUBTAB' };
  }
  if (state.activeTab !== 'cockpit') {
    return { action: 'GO_COCKPIT' };
  }

  const windowMs = state.exitConfirmWindowMs ?? DEFAULT_EXIT_CONFIRM_WINDOW_MS;
  if (
    state.lastRootBackPressMs !== null &&
    state.nowMs - state.lastRootBackPressMs >= 0 &&
    state.nowMs - state.lastRootBackPressMs <= windowMs
  ) {
    return { action: 'MINIMIZE_APP' };
  }

  return {
    action: 'PROMPT_EXIT',
    nextLastRootBackPressMs: state.nowMs,
  };
}

export interface BackOverlayStack {
  register: (handler: () => void) => () => void;
  pop: () => boolean;
  size: () => number;
  clear: () => void;
}

/**
 * Creates a LIFO stack of back-button overlay close handlers.
 */
export function createBackOverlayStack(): BackOverlayStack {
  const entries: Array<{ id: symbol; handler: () => void }> = [];

  return {
    register(handler: () => void): () => void {
      const id = Symbol('backOverlay');
      entries.push({ id, handler });
      let removed = false;
      return () => {
        if (removed) return;
        removed = true;
        const idx = entries.findIndex((entry) => entry.id === id);
        if (idx !== -1) {
          entries.splice(idx, 1);
        }
      };
    },
    pop(): boolean {
      const top = entries[entries.length - 1];
      if (!top) return false;
      top.handler();
      return true;
    },
    size(): number {
      return entries.length;
    },
    clear(): void {
      entries.length = 0;
    },
  };
}

export const backOverlayStack = createBackOverlayStack();
