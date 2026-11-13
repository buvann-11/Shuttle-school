/**
 * A stand-in 2D context that accepts every call and records method names and
 * any non-finite numeric arguments, so render code can be exercised in jsdom.
 */
export function createMockContext() {
  const calls: string[] = [];
  const badArgs: string[] = [];
  const state: Record<string | symbol, unknown> = {};
  const ctx = new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient')
        return () => ({ addColorStop: () => undefined });
      if (prop === 'measureText') return (text: string) => ({ width: text.length * 9 });
      if (prop === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (prop === 'canvas') return { width: 1280, height: 720 };
      return (...args: unknown[]) => {
        calls.push(String(prop));
        args.forEach((a) => {
          if (typeof a === 'number' && !Number.isFinite(a))
            badArgs.push(`${String(prop)}(${String(a)})`);
        });
      };
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, badArgs };
}
