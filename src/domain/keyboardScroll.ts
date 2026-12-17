export interface KeyboardInsetInput {
  layoutHeight: number;
  visualViewportHeight: number;
  visualViewportOffsetTop: number;
  thresholdPx?: number;
}

export interface KeyboardInsetResult {
  insetPx: number;
  isKeyboardOpen: boolean;
}

const DEFAULT_KEYBOARD_THRESHOLD_PX = 100;

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'range',
  'color',
  'hidden',
]);

/**
 * Computes the soft-keyboard occlusion inset in CSS pixels using VisualViewport
 * geometry relative to the layout viewport height.
 */
export function computeKeyboardInsetPx(input: KeyboardInsetInput): KeyboardInsetResult {
  const thresholdPx = input.thresholdPx ?? DEFAULT_KEYBOARD_THRESHOLD_PX;
  const raw = Math.round(
    input.layoutHeight - input.visualViewportHeight - input.visualViewportOffsetTop
  );
  if (raw >= thresholdPx) {
    return { insetPx: raw, isKeyboardOpen: true };
  }
  return { insetPx: 0, isKeyboardOpen: false };
}

/**
 * Returns true if the focused DOM element opens a soft keyboard / text input bar.
 */
export function isTextInputElement(
  el: { tagName: string; type?: string } | null
): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (tag !== 'INPUT') {
    return false;
  }
  const inputType = (el.type ?? 'text').toLowerCase();
  return !NON_TEXT_INPUT_TYPES.has(inputType);
}
