export class RfidScannerBuffer {
  constructor(maxGapMs = 50, resetAfterMs = 100) {
    this.maxGapMs = maxGapMs;
    this.resetAfterMs = resetAfterMs;
    this.value = '';
    this.lastAt = null;
  }

  get length() {
    return this.value.length;
  }

  push(character, timestamp) {
    let flushed = '';
    if (this.value && timestamp - this.lastAt >= this.maxGapMs) {
      flushed = this.flush();
    }
    this.value += character;
    this.lastAt = timestamp;
    return { flushed };
  }

  finish(timestamp) {
    const text = this.value;
    const isScan =
      text.length >= 4 &&
      this.lastAt !== null &&
      timestamp - this.lastAt < this.resetAfterMs;
    this.flush();
    return { uid: isScan ? text.trim().toUpperCase() : null, text: isScan ? '' : text };
  }

  flush() {
    const text = this.value;
    this.value = '';
    this.lastAt = null;
    return text;
  }
}

export class RfidScannerInput {
  constructor(maxGapMs = 50, resetAfterMs = 100) {
    this.buffer = new RfidScannerBuffer(maxGapMs, resetAfterMs);
    this.target = null;
  }

  keydown(key, timestamp, activeTarget, modifiers = {}) {
    if (key === 'Enter' && this.buffer.length) {
      const target = this.target;
      const result = this.buffer.finish(timestamp);
      this.target = null;
      return {
        preventDefault: Boolean(result.uid),
        stopPropagation: Boolean(result.uid),
        resetTimer: true,
        uid: result.uid,
        text: result.text,
        target,
      };
    }

    if (
      key.length !== 1 ||
      modifiers.ctrlKey ||
      modifiers.metaKey ||
      modifiers.altKey ||
      modifiers.isComposing
    ) {
      return null;
    }

    const firstCharacter = this.buffer.length === 0;
    const previousTarget = this.target;
    const { flushed } = this.buffer.push(key, timestamp);
    if (firstCharacter || flushed) this.target = activeTarget;
    return {
      preventDefault: true,
      stopPropagation: true,
      resetTimer: false,
      uid: null,
      text: flushed,
      target: flushed ? previousTarget : null,
    };
  }

  timeout() {
    const target = this.target;
    const text = this.buffer.flush();
    this.target = null;
    return { text, target };
  }
}
