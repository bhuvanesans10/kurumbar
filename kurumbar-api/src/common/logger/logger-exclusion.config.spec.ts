import {
  shouldExcludeLog,
  shouldExcludeLogByUrl,
} from "./logger-exclusion.config";

describe("shouldExcludeLog", () => {
  it("should return true for excluded controllers", () => {
    expect(shouldExcludeLog("HealthController")).toBe(true);
    expect(shouldExcludeLog("AuthController")).toBe(true);
    expect(shouldExcludeLog("OtpController")).toBe(true);
  });

  it("should return false for non-excluded controllers", () => {
    expect(shouldExcludeLog("MembersController")).toBe(false);
    expect(shouldExcludeLog("MatrimonyController")).toBe(false);
    expect(shouldExcludeLog("")).toBe(false);
  });
});

describe("shouldExcludeLogByUrl", () => {
  it("should return true for excluded URLs", () => {
    expect(shouldExcludeLogByUrl("/health")).toBe(true);
    expect(shouldExcludeLogByUrl("/_health")).toBe(true);
    expect(shouldExcludeLogByUrl("/ping")).toBe(true);
    expect(shouldExcludeLogByUrl("/metrics")).toBe(true);
    expect(shouldExcludeLogByUrl("/api/metrics")).toBe(true);
    expect(shouldExcludeLogByUrl("/api/auth/admin/login")).toBe(true);
    expect(shouldExcludeLogByUrl("/api/otp/send")).toBe(true);
  });

  it("should return false for non-excluded URLs", () => {
    expect(shouldExcludeLogByUrl("/")).toBe(false);
    expect(shouldExcludeLogByUrl("/api/members")).toBe(false);
    expect(shouldExcludeLogByUrl("")).toBe(false);
  });
});
