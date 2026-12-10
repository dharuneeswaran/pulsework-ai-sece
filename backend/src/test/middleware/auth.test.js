import requireAuth from "../../middleware/auth.js";
import jwt from "jsonwebtoken";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const testSecret = "unit-test-jwt-secret-that-is-long-enough";
const originalJwtSecret = process.env.JWT_SECRET;

describe("authentication requirement middleware", () => {
  let req;
  let res;
  let next;

  beforeAll(() => {
    process.env.JWT_SECRET = testSecret;
  });

  afterAll(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  beforeEach(() => {
    process.env.JWT_SECRET = testSecret;
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
  });

  test("rejects a request without an authorization header", () => {
    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "login required." });
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects an authorization header without the Bearer scheme", () => {
    req.headers.authorization = "tokenGoesHere";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "login required." });
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects a token with an invalid structure", () => {
    req.headers.authorization = "Bearer not-a-jwt";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Invalid authentication token. Please log in again.",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects authentication when the JWT secret is not configured", () => {
    process.env.JWT_SECRET = "too-short";
    req.headers.authorization = "Bearer header.payload.signature";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
      message: "Authentication is not configured.",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects a token signed with a different secret", () => {
    const token = jwt.sign(
      { sub: "6b151b4808114b0773eeec4c", role: "member" },
      "different-unit-test-secret-that-is-long-enough"
    );
    req.headers.authorization = `Bearer ${token}`;

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Invalid authentication token. Please log in again.",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("accepts a valid token signed with the configured secret", () => {
    const token = jwt.sign(
      { role: "member" },
      testSecret,
      {
        subject: "6b151b4808114b0773eeec4c",
        expiresIn: "1h",
      }
    );
    req.headers.authorization = `Bearer ${token}`;

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({
      userId: "6b151b4808114b0773eeec4c",
      role: "member",
    });
  });
});
