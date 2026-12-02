import "@testing-library/jest-dom/vitest";
import { expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

expect.extend(axeMatchers);

// jsdom has no canvas; axe probes it for icon ligatures and logs noise. Returning null is the supported "unavailable" answer.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;

declare module "vitest" {
  interface Assertion {
    toHaveNoViolations(): void;
  }
}
