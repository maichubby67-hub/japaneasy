import { describe, expect, it } from "vitest";
import { LMS } from "@/constants/labels.vi";
import { describeAuthError, describeLinkError } from "./auth-errors";

describe("describeAuthError", () => {
  it("explains the built-in email rate limit and keeps the raw message", () => {
    const text = describeAuthError({ message: "email rate limit exceeded", code: "over_email_send_rate_limit", status: 429 });
    expect(text).toContain(LMS.authErrors.rateLimit);
    expect(text).toContain("email rate limit exceeded");
  });
  it("detects a wrong API key", () => {
    expect(describeAuthError({ message: "Invalid API key", status: 401 })).toContain(LMS.authErrors.badKey);
  });
  it("detects an unreachable Supabase URL", () => {
    expect(describeAuthError({ message: "fetch failed", name: "AuthRetryableFetchError", status: 0 })).toContain(
      LMS.authErrors.badUrl,
    );
  });
  it("falls back to the generic text plus the raw error", () => {
    expect(describeAuthError({ message: "boom", code: "x" })).toBe(`${LMS.loginFailed} (x: boom)`);
  });
});

describe("describeLinkError", () => {
  it("explains a link opened in another browser", () => {
    expect(describeLinkError("bad_code_verifier")).toBe(LMS.authErrors.linkOtherBrowser);
  });
  it("explains expired or reused links", () => {
    expect(describeLinkError("otp_expired")).toBe(LMS.authErrors.linkInvalid);
  });
});
