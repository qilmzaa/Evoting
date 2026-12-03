import { useEffect, useRef } from 'react';
import { RfidScannerInput } from '../lib/rfidScannerCore.mjs';

type ScanHandler = (uid: string) => void | Promise<void>;
type TextTarget = HTMLInputElement | HTMLTextAreaElement;

function getTextTarget(element: Element | null): TextTarget | null {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    return element;
  }
  return null;
}

function insertTypedText(target: TextTarget | null, text: string) {
  if (!target?.isConnected || !text) return;
  const start = target.selectionStart ?? target.value.length;
  const end = target.selectionEnd ?? start;
  try {
    target.setRangeText(text, start, end, 'end');
  } catch {
    const setter = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(target),
      'value',
    )?.set;
    setter?.call(target, `${target.value.slice(0, start)}${text}${target.value.slice(end)}`);
  }
  const InputEventConstructor = target.ownerDocument.defaultView?.InputEvent;
  target.dispatchEvent(
    InputEventConstructor
      ? new InputEventConstructor('input', { bubbles: true, inputType: 'insertText', data: text })
      : new Event('input', { bubbles: true }),
  );
}

export default function useRfidScanner(enabled: boolean, onScan: ScanHandler) {
  const handlerRef = useRef(onScan);
  useEffect(() => {
    handlerRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return;

    const scanner = new RfidScannerInput();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };

    const flushText = () => {
      clearTimer();
      const pending = scanner.timeout();
      insertTypedText(pending.target as TextTarget | null, pending.text);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const action = scanner.keydown(
        event.key,
        performance.now(),
        getTextTarget(document.activeElement),
        event,
      );
      if (!action) return;
      clearTimer();
      if (action.preventDefault) event.preventDefault();
      if (action.stopPropagation) event.stopPropagation();
      if (action.text) insertTypedText(action.target as TextTarget | null, action.text);
      if (action.uid) {
        Promise.resolve(handlerRef.current(action.uid)).catch((error: unknown) => {
          console.error('Gagal memproses UID hasil scan.', error);
        });
      }
      if (action.resetTimer) return;
      clearTimer();
      timer = setTimeout(flushText, 100);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      flushText();
    };
  }, [enabled]);
}
