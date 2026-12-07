// Minimal ambient types for Node's built-in test runner so `tsc --noEmit` and
// `astro check` type-check `*.test.ts` strictly without adding `@types/node`.

declare module "node:test" {
  export function describe(
    name: string,
    fn: () => void | Promise<void>,
  ): void;
  export function it(
    name: string,
    fn: () => void | Promise<void>,
  ): void;
}

declare module "node:assert/strict" {
  export function equal<T>(
    actual: unknown,
    expected: T,
    message?: string | Error,
  ): asserts actual is T;
  export function deepEqual<T>(
    actual: unknown,
    expected: T,
    message?: string | Error,
  ): asserts actual is T;
  export function ok(
    value: unknown,
    message?: string | Error,
  ): asserts value;
  export function throws(
    block: () => unknown,
    error?: RegExp | (new (...args: never[]) => Error) | ((err: unknown) => boolean),
    message?: string | Error,
  ): void;

  const assertStrict: {
    equal: typeof equal;
    deepEqual: typeof deepEqual;
    ok: typeof ok;
    throws: typeof throws;
  };
  export default assertStrict;
}
