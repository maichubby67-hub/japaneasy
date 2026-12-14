import { describe, expect, it } from "vitest";
import { normalizeSupabaseUrl } from "./config";

describe("normalizeSupabaseUrl", () => {
  it("strips spaces, trailing slashes and /rest/v1", () => {
    expect(normalizeSupabaseUrl(" https://abc.supabase.co/rest/v1/ ")).toBe("https://abc.supabase.co");
    expect(normalizeSupabaseUrl("https://abc.supabase.co/")).toBe("https://abc.supabase.co");
  });
});
