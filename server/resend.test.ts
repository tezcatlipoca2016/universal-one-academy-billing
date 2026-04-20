import { describe, it, expect } from "vitest";
import { Resend } from "resend";

describe("Resend API Key Validation", () => {
  it("should connect to Resend API with the configured key", async () => {
    const apiKey = process.env.RESEND_API_KEY;
    expect(apiKey, "RESEND_API_KEY must be set").toBeTruthy();

    const resend = new Resend(apiKey!);
    const { data, error } = await resend.domains.list();

    expect(error, `Resend API error: ${error?.message}`).toBeNull();
    expect(data).toBeDefined();
    console.log(`[Resend] API key valid. Domains found: ${data?.data?.length ?? 0}`);
  }, 15000);
});
