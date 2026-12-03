export class RfidScannerBuffer {
  constructor(maxGapMs?: number, resetAfterMs?: number);
  readonly length: number;
  push(character: string, timestamp: number): { flushed: string };
  finish(timestamp: number): { uid: string | null; text: string };
  flush(): string;
}

export interface RfidKeyAction {
  preventDefault: boolean;
  stopPropagation: boolean;
  resetTimer: boolean;
  uid: string | null;
  text: string;
  target: unknown;
}

export class RfidScannerInput {
  constructor(maxGapMs?: number, resetAfterMs?: number);
  keydown(
    key: string,
    timestamp: number,
    activeTarget: unknown,
    modifiers?: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; isComposing?: boolean },
  ): RfidKeyAction | null;
  timeout(): { text: string; target: unknown };
}
