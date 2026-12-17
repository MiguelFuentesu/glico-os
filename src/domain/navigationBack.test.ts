import { describe, expect, it, vi } from 'vitest';
import {
  createBackOverlayStack,
  resolveBackAction,
  type BackNavigationState,
} from './navigationBack';

const BASE_STATE: BackNavigationState = {
  onboardingRequired: false,
  registeredOverlayCount: 0,
  settingsOpen: false,
  mealModalOpen: false,
  hasNonDefaultSubTab: false,
  activeTab: 'cockpit',
  lastRootBackPressMs: null,
  nowMs: 10000,
};

describe('resolveBackAction', () => {
  it('minimizes app when mandatory No-SaMD onboarding is pending so user cannot bypass it', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        onboardingRequired: true,
        registeredOverlayCount: 1,
        settingsOpen: true,
        mealModalOpen: true,
        activeTab: 'telemetry',
      })
    ).toEqual({ action: 'MINIMIZE_APP' });
  });

  it('prioritizes registered LIFO overlays (e.g. AiConsentModal) over other modals', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        registeredOverlayCount: 1,
        settingsOpen: true,
        mealModalOpen: true,
        hasNonDefaultSubTab: true,
        activeTab: 'registry',
      })
    ).toEqual({ action: 'POP_OVERLAY' });
  });

  it('closes settings modal before meal modal, sub-tabs, or main tab', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        settingsOpen: true,
        mealModalOpen: true,
        hasNonDefaultSubTab: true,
        activeTab: 'pantry',
      })
    ).toEqual({ action: 'CLOSE_SETTINGS' });
  });

  it('closes meal modal before resetting sub-tab or returning to cockpit', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        mealModalOpen: true,
        hasNonDefaultSubTab: true,
        activeTab: 'registry',
      })
    ).toEqual({ action: 'CLOSE_MEAL_MODAL' });
  });

  it('resets a non-default sub-tab back to the tab default before leaving the main tab', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        hasNonDefaultSubTab: true,
        activeTab: 'telemetry',
      })
    ).toEqual({ action: 'RESET_SUBTAB' });
  });

  it('returns to cockpit from secondary main tabs when no modals or sub-tabs are open', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        activeTab: 'pantry',
      })
    ).toEqual({ action: 'GO_COCKPIT' });
  });

  it('prompts on first root back press on cockpit and minimizes on second press within 2000ms', () => {
    const first = resolveBackAction({
      ...BASE_STATE,
      activeTab: 'cockpit',
      lastRootBackPressMs: null,
      nowMs: 10000,
    });
    expect(first).toEqual({
      action: 'PROMPT_EXIT',
      nextLastRootBackPressMs: 10000,
    });

    const second = resolveBackAction({
      ...BASE_STATE,
      activeTab: 'cockpit',
      lastRootBackPressMs: 10000,
      nowMs: 11500,
    });
    expect(second).toEqual({ action: 'MINIMIZE_APP' });
  });

  it('re-prompts if the second back press on root occurs after the 2000ms confirmation window', () => {
    expect(
      resolveBackAction({
        ...BASE_STATE,
        activeTab: 'cockpit',
        lastRootBackPressMs: 10000,
        nowMs: 12500,
      })
    ).toEqual({
      action: 'PROMPT_EXIT',
      nextLastRootBackPressMs: 12500,
    });
  });
});

describe('createBackOverlayStack', () => {
  it('invokes handlers in LIFO order and supports idempotent unregister', () => {
    const stack = createBackOverlayStack();
    const order: string[] = [];
    const h1 = vi.fn(() => order.push('first'));
    const h2 = vi.fn(() => order.push('second'));

    const unreg1 = stack.register(h1);
    const unreg2 = stack.register(h2);
    expect(stack.size()).toBe(2);

    expect(stack.pop()).toBe(true);
    expect(order).toEqual(['second']);

    unreg2();
    unreg2();
    expect(stack.size()).toBe(1);

    expect(stack.pop()).toBe(true);
    expect(order).toEqual(['second', 'first']);

    unreg1();
    expect(stack.size()).toBe(0);
    expect(stack.pop()).toBe(false);
  });
});
