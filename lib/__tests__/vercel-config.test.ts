import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("vercel configuration", () => {
  it("declares the Next.js framework and Build Output directory", () => {
    const configPath = resolve(process.cwd(), "vercel.json");
    const raw = readFileSync(configPath, "utf-8");
    const config = JSON.parse(raw) as {
      framework?: string;
      outputDirectory?: string;
    };

    expect(config.framework).toBe("nextjs");
    expect(config.outputDirectory).toBe(".vercel/output");
  });
});
