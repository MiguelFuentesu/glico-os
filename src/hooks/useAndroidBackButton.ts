import { useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import type { AppTab } from '../components/layout/BottomNav';
import { backOverlayStack, resolveBackAction } from '../domain/navigationBack';

const EXIT_PROMPT_DURATION_MS = 2000;

/**
 * Registers a transient modal or overlay onto the LIFO native back stack while open.
 */
export function useRegisterBackOverlay(isOpen: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    return backOverlayStack.register(() => {
      onCloseRef.current();
    });
  }, [isOpen]);
}

interface UseAndroidBackButtonOptions {
  onboardingRequired: boolean;
  settingsOpen: boolean;
  mealModalOpen: boolean;
  hasNonDefaultSubTab: boolean;
  activeTab: AppTab;
  onCloseSettings: () => void;
  onCloseMealModal: () => void;
  onResetSubTab: () => void;
  onGoCockpit: () => void;
}

/**
 * Bridges Capacitor's native Android `backButton` listener (supporting both
 * 3-button system navigation and edge-swipe back gestures via OnBackPressedDispatcher)
 * to GLICO OS modal/tab navigation state.
 */
export function useAndroidBackButton(options: UseAndroidBackButtonOptions): {
  exitPromptVisible: boolean;
} {
  const [exitPromptVisible, setExitPromptVisible] = useState(false);
  const lastRootBackPressRef = useRef<number | null>(null);
  const exitPromptTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const latestRef = useRef(options);
  latestRef.current = options;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return undefined;
    }

    let disposed = false;
    let listenerHandle: PluginListenerHandle | null = null;

    const handleBack = async () => {
      const current = latestRef.current;
      const result = resolveBackAction({
        onboardingRequired: current.onboardingRequired,
        registeredOverlayCount: backOverlayStack.size(),
        settingsOpen: current.settingsOpen,
        mealModalOpen: current.mealModalOpen,
        hasNonDefaultSubTab: current.hasNonDefaultSubTab,
        activeTab: current.activeTab,
        lastRootBackPressMs: lastRootBackPressRef.current,
        nowMs: Date.now(),
        exitConfirmWindowMs: EXIT_PROMPT_DURATION_MS,
      });

      switch (result.action) {
        case 'POP_OVERLAY':
          backOverlayStack.pop();
          return;
        case 'CLOSE_SETTINGS':
          current.onCloseSettings();
          return;
        case 'CLOSE_MEAL_MODAL':
          current.onCloseMealModal();
          return;
        case 'RESET_SUBTAB':
          current.onResetSubTab();
          return;
        case 'GO_COCKPIT':
          current.onGoCockpit();
          return;
        case 'PROMPT_EXIT':
          lastRootBackPressRef.current = result.nextLastRootBackPressMs;
          setExitPromptVisible(true);
          if (exitPromptTimerRef.current !== null) {
            clearTimeout(exitPromptTimerRef.current);
          }
          exitPromptTimerRef.current = setTimeout(() => {
            lastRootBackPressRef.current = null;
            setExitPromptVisible(false);
            exitPromptTimerRef.current = null;
          }, EXIT_PROMPT_DURATION_MS);
          return;
        case 'MINIMIZE_APP':
          if (exitPromptTimerRef.current !== null) {
            clearTimeout(exitPromptTimerRef.current);
            exitPromptTimerRef.current = null;
          }
          lastRootBackPressRef.current = null;
          setExitPromptVisible(false);
          try {
            await CapApp.minimizeApp();
          } catch {
            try {
              await CapApp.exitApp();
            } catch {
              // Ignore in non-native fallbacks
            }
          }
          return;
      }
    };

    void CapApp.addListener('backButton', () => {
      void handleBack();
    }).then((handle) => {
      if (disposed) {
        void handle.remove();
      } else {
        listenerHandle = handle;
      }
    });

    return () => {
      disposed = true;
      if (listenerHandle) {
        void listenerHandle.remove();
      }
      if (exitPromptTimerRef.current !== null) {
        clearTimeout(exitPromptTimerRef.current);
        exitPromptTimerRef.current = null;
      }
    };
  }, []);

  return { exitPromptVisible };
}
