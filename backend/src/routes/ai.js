import { Router } from "express";
import { analyzeContent } from "../ai/gemini-test.js";
import Task from "../models/Task.js";

const router = Router();

router.post("/analyse", async (req, res) => {
  const { content } = req.body ?? {};
  if (typeof content !== "string" || !content.trim()) {
    return res.status(400).json({ message: "Content must be a non-empty string." });
  }

  try {
    const result = await analyzeContent(content.trim());
    return res.json({ message: "Content analysed successfully", result });
  } catch (error) {
    console.error("Content analysis failed:", error);
    const status = error.message === "GEMINI_API_KEY is not configured." ? 503 : 502;
    return res.status(status).json({
      message: status === 503
        ? "AI analysis is not configured on the server."
        : "Unable to analyze content. Please try again.",
    });
  }
});

router.post("/analyse/:taskId", async (req, res) => {
  try {
    const { prompt: userPrompt } = req.body ?? {};
    if (userPrompt !== undefined && typeof userPrompt !== "string") {
      return res.status(400).json({ message: "The prompt must be text." });
    }
    if (typeof userPrompt === "string" && userPrompt.trim().length > 2000) {
      return res.status(400).json({ message: "The prompt must be 2000 characters or fewer." });
    }

    const task = await Task.findOne({
      _id: req.params.taskId,
      userId: req.user.userId,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const analysisRequest = userPrompt?.trim() ||
      "Analyze the task description. Summarize its purpose, identify key requirements and any risks or ambiguities, and suggest practical next steps.";
    const prompt = `You are analyzing a task. Follow the user's request using the task details below as context.
Respond in clear, readable plain text. Do not use Markdown formatting, asterisks, hash marks, backticks, or Markdown bullets. Use short paragraphs and numbered plain-text steps where useful.

Title: ${task.title}
Description: ${task.description?.trim() || "No description provided."}
Status: ${task.status}
Owner: ${task.owner}

User request: ${analysisRequest}`;
    const result = await analyzeContent(prompt);
    return res.json({ message: "Task analysed successfully", taskId: task.id, result });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid task ID." });
    }

    console.error("Task analysis failed:", error);
    const status = error.message === "GEMINI_API_KEY is not configured." ? 503 : 502;
    return res.status(status).json({
      message: status === 503
        ? "AI analysis is not configured on the server."
        : "Unable to analyze task. Please try again.",
    });
  }
});

export default router;
