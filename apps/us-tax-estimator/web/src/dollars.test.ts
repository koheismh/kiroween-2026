import { describe, expect, it } from "vitest";
import { formatMinorUnits, parseWholeDollars } from "./dollars.ts";

describe("parseWholeDollars", () => {
  it("converts whole dollars to cents", () => {
    expect(parseWholeDollars("50000")).toEqual({ ok: true, cents: 5000000 });
    expect(parseWholeDollars("50,000")).toEqual({ ok: true, cents: 5000000 });
    expect(parseWholeDollars(" $15,750 ")).toEqual({ ok: true, cents: 1575000 });
    expect(parseWholeDollars("0")).toEqual({ ok: true, cents: 0 });
    expect(parseWholeDollars("007")).toEqual({ ok: true, cents: 700 });
  });

  it("is exact where floating-point multiplication is not", () => {
    // 1.15 * 100 === 114.99999999999999 in IEEE doubles; whole dollars never take that path.
    expect(parseWholeDollars("1000000000")).toEqual({ ok: true, cents: 100000000000 });
    expect(parseWholeDollars("90071992547409")).toEqual({ ok: true, cents: 9007199254740900 });
  });

  it("rejects empty, decimal, signed, exponent, and misgrouped input", () => {
    expect(parseWholeDollars("")).toEqual({ ok: false, code: "EMPTY" });
    expect(parseWholeDollars("   ")).toEqual({ ok: false, code: "EMPTY" });
    for (const bad of ["1.5", "50,000.00", "-5", "+5", "1e6", "abc", "12,34", "1,2345", "5 000"]) {
      expect(parseWholeDollars(bad)).toEqual({ ok: false, code: "NOT_WHOLE_DOLLARS" });
    }
  });

  it("rejects values that would leave the safe integer range", () => {
    expect(parseWholeDollars("90071992547410")).toEqual({ ok: false, code: "TOO_LARGE" });
    expect(parseWholeDollars("99999999999999999999")).toEqual({ ok: false, code: "TOO_LARGE" });
  });
});

describe("formatMinorUnits", () => {
  it("formats cents with grouping and two places", () => {
    expect(formatMinorUnits(1575000, 100)).toBe("15,750.00");
    expect(formatMinorUnits(387150, 100)).toBe("3,871.50");
    expect(formatMinorUnits(5, 100)).toBe("0.05");
    expect(formatMinorUnits(0, 100)).toBe("0.00");
    expect(formatMinorUnits(-1050, 100)).toBe("-10.50");
  });
});
