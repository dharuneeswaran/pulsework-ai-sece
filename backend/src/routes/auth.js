import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import getJwtSecret from "../config/jwt.js";
const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .refine((password) => password.trim().length > 0, "Password cannot contain only spaces."),
});

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z
    .string()
    .min(1, "Password is required.")
    .refine((password) => password.trim().length > 0, "Password cannot contain only spaces."),
});

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const validateInput = (schema, body, res) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    res.status(400).json({ message: "Request body must be a JSON object." });
    return null;
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    res.status(400).json({
      message: result.error.issues[0]?.message ?? "Invalid request data.",
    });
    return null;
  }

  return result.data;
};

router.post("/register", (req, res) => {
  const input = validateInput(registerSchema, req.body, res);
  if (!input) return;

  const { name, email, password } = input;
  const normalizedEmail = email.toLowerCase();

  return User.findOne({ email: normalizedEmail })
    .then((existingUser) => {
      if (existingUser) {
        res.status(409).json({
          message: "An account with this email already exists.",
        });
        return null;
      }

      return bcrypt.hash(password, 10).then((passwordHash) =>
        User.create({
          name: name.trim(),
          email: normalizedEmail,
          passwordHash,
        })
      );
    })
    .then((user) => {
      if (!user) return;
      return res.status(201).json({
        message: "Account created successfully.",
        user: publicUser(user),
      });
    })
    .catch((error) => {
      console.error("Registration failed:", error);
      if (error.code === 11000) {
        return res.status(409).json({
          message: "An account with this email already exists.",
        });
      }
      return res.status(500).json({ message: "Unable to create the account." });
    });
});

router.post("/login", (req, res) => {
  const input = validateInput(loginSchema, req.body, res);
  if (!input) return;

  const { email, password } = input;

  const jwtSecret = getJwtSecret();
  if (!jwtSecret) {
    console.error("JWT_SECRET must be configured with at least 32 characters.");
    return res.status(503).json({
      message: "Login is unavailable because JWT authentication is not configured.",
    });
  }

  return User.findOne({ email: email.toLowerCase() })
    .then((user) => {
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password." });
      }

      return bcrypt.compare(password, user.passwordHash).then((isMatch) => {
        if (!isMatch) {
          return res.status(401).json({ message: "Invalid email or password." });
        }

        const token = jwt.sign(
          { role: user.role },
          jwtSecret,
          { subject: user.id, expiresIn: "1d" }
        );

        return res.json({
          message: "Login successful.",
          token,
          user: publicUser(user),
        });
      });
    })
    .catch((error) => {
      console.error("Login failed:", error);
      return res.status(500).json({
        message: "Unable to log in. Please try again.",
      });
    });
});

export default router;