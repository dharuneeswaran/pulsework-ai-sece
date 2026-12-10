import rateLimit from "express-rate-limit";

const aiRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user.userId,
  handler: (req, res) => {
    res.status(429).json({
      message: "Too many requests from this user, please try again after 5 minutes.",
    });
  },
});

export default aiRateLimiter;
