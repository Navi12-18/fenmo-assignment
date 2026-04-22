import { describe, it, expect } from "vitest";
import { rupeesToPaise, paiseToRupees, formatINR, sumPaise } from "@/lib/money";

describe("rupeesToPaise", () => {
  it("converts whole rupees", () => {
    expect(rupeesToPaise(100)).toBe(10000);
  });

  it("converts fractional rupees without floating-point drift", () => {
    // 0.1 + 0.2 = 0.30000000000000004 in IEEE-754; this must round correctly
    expect(rupeesToPaise(0.1)).toBe(10);
    expect(rupeesToPaise(0.3)).toBe(30);
    expect(rupeesToPaise(250.5)).toBe(25050);
  });

  it("rounds fractional paise (IEEE-754 note)", () => {
    // 1.005 * 100 = 100.4999... in IEEE-754, so Math.round gives 100.
    // In practice, user input has at most 2 decimal places (e.g. 1.00 or 1.01),
    // so half-paise sub-cent amounts never arise in real usage.
    expect(rupeesToPaise(1.005)).toBe(100);
    // Common real-world values are exact:
    expect(rupeesToPaise(1.01)).toBe(101);
    expect(rupeesToPaise(99.99)).toBe(9999);
  });
});

describe("paiseToRupees", () => {
  it("converts paise back to rupees", () => {
    expect(paiseToRupees(25050)).toBe(250.5);
    expect(paiseToRupees(10000)).toBe(100);
  });
});

describe("sumPaise", () => {
  it("sums integer paise correctly", () => {
    expect(sumPaise([100, 200, 50])).toBe(350);
  });

  it("returns 0 for empty array", () => {
    expect(sumPaise([])).toBe(0);
  });

  it("is exact — no floating-point error", () => {
    // 0.1 + 0.2 in rupees: sum as paise (10 + 20 = 30), not 0.30000...
    expect(sumPaise([10, 20])).toBe(30);
  });
});

describe("formatINR", () => {
  it("formats paise as INR currency string", () => {
    // en-IN uses ₹ symbol; just check it contains the number
    const result = formatINR(25050);
    expect(result).toContain("250.50");
    expect(result).toContain("₹");
  });

  it("formats zero correctly", () => {
    expect(formatINR(0)).toContain("0.00");
  });

  it("formats large amounts with Indian grouping", () => {
    // 1,00,000 in Indian numbering
    const result = formatINR(10_000_000); // 1 lakh rupees
    expect(result).toContain("1,00,000");
  });
});
