import { describe, expect, it } from 'vitest';
import { computeKeyboardInsetPx, isTextInputElement } from './keyboardScroll';

describe('computeKeyboardInsetPx', () => {
  it('returns 0 inset when viewport matches layout height (keyboard closed)', () => {
    expect(
      computeKeyboardInsetPx({
        layoutHeight: 812,
        visualViewportHeight: 812,
        visualViewportOffsetTop: 0,
      })
    ).toEqual({ insetPx: 0, isKeyboardOpen: false });
  });

  it('ignores minor viewport deltas below threshold such as browser URL bar shifts', () => {
    expect(
      computeKeyboardInsetPx({
        layoutHeight: 812,
        visualViewportHeight: 750,
        visualViewportOffsetTop: 0,
      })
    ).toEqual({ insetPx: 0, isKeyboardOpen: false });
  });

  it('calculates exact inset when Android soft keyboard overlays the layout viewport', () => {
    expect(
      computeKeyboardInsetPx({
        layoutHeight: 840,
        visualViewportHeight: 510,
        visualViewportOffsetTop: 12,
      })
    ).toEqual({ insetPx: 318, isKeyboardOpen: true });
  });

  it('clamps negative deltas to 0 without marking keyboard open', () => {
    expect(
      computeKeyboardInsetPx({
        layoutHeight: 800,
        visualViewportHeight: 810,
        visualViewportOffsetTop: 0,
      })
    ).toEqual({ insetPx: 0, isKeyboardOpen: false });
  });
});

describe('isTextInputElement', () => {
  it('detects text-like inputs, textareas, and selects', () => {
    expect(isTextInputElement({ tagName: 'input', type: 'text' })).toBe(true);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'number' })).toBe(true);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'search' })).toBe(true);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'time' })).toBe(true);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'password' })).toBe(true);
    expect(isTextInputElement({ tagName: 'textarea' })).toBe(true);
    expect(isTextInputElement({ tagName: 'select' })).toBe(true);
  });

  it('excludes non-keyboard controls and null elements', () => {
    expect(isTextInputElement(null)).toBe(false);
    expect(isTextInputElement({ tagName: 'DIV' })).toBe(false);
    expect(isTextInputElement({ tagName: 'BUTTON' })).toBe(false);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'radio' })).toBe(false);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'file' })).toBe(false);
    expect(isTextInputElement({ tagName: 'INPUT', type: 'submit' })).toBe(false);
  });
});
