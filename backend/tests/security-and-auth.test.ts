import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("Security and auth hardening", () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeAll(async () => {
    app = await createApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("sets security headers via @fastify/helmet on /api/health", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/health",
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("SAMEORIGIN");
  });

  it("rejects unauthenticated access to protected endpoints with 401", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/orders/mine",
    });

    expect(res.statusCode).toBe(401);
  });

  it("throws on startup in production when JWT_SECRET is missing", async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;
    process.env.NODE_ENV = "production";
    delete process.env.JWT_SECRET;

    try {
      await expect(createApp()).rejects.toThrow(
        "JWT_SECRET debe estar definido en producción.",
      );
    } finally {
      if (prevNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = prevNodeEnv;
      }
      if (prevJwt !== undefined) {
        process.env.JWT_SECRET = prevJwt;
      }
    }
  });
});
