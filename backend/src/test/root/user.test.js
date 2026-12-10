import express from "express";
import request from "supertest";
import { beforeAll, describe, expect, test } from "@jest/globals";
import userRouter from "../../routes/users.js";

describe("user routes", () => {
  let app;
  let createdUserId;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use("/api/user", userRouter);
  });

  test("returns the list of users", async () => {
    const response = await request(app).get("/api/user");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        id: 1,
        username: "Bala",
        email: "bala@gmail.com",
        phonenumber: "6379293631",
      },
      {
        id: 2,
        username: "Dharun",
        email: "dharun@gmail.com",
        phonenumber: "1234567890",
      },
    ]);
  });

  test("returns a user by ID and reports an unknown ID", async () => {
    const foundResponse = await request(app).get("/api/user/1");
    const missingResponse = await request(app).get("/api/user/999");

    expect(foundResponse.status).toBe(200);
    expect(foundResponse.body).toEqual({
      id: 1,
      username: "Bala",
      email: "bala@gmail.com",
      phonenumber: "6379293631",
    });
    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body).toEqual({ message: "User not found" });
  });

  test("creates a user", async () => {
    const response = await request(app).post("/api/user").send({
      username: "Asha",
      email: "asha@example.com",
      phonenumber: "5551234567",
    });

    expect(response.status).toBe(201);
    expect(response.body).toHaveLength(3);
    expect(response.body[2]).toEqual({
      id: 3,
      username: "Asha",
      email: "asha@example.com",
      phonenumber: "5551234567",
    });
    createdUserId = response.body[2].id;
  });

  test("rejects a user without all required fields", async () => {
    const response = await request(app).post("/api/user").send({
      username: "Missing contact details",
      email: "missing@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Username, email, and phone number are required",
    });
  });

  test("updates an existing user and reports an unknown ID", async () => {
    const updatedResponse = await request(app).put("/api/user/1").send({
      username: "Bala Updated",
      email: "bala.updated@gmail.com",
      phonenumber: "6379293632",
    });
    const missingResponse = await request(app).put("/api/user/999").send({
      username: "Unknown",
    });

    expect(updatedResponse.status).toBe(200);
    expect(updatedResponse.body).toEqual({
      message: "User updated successfully",
      Updateduser: {
        id: 1,
        username: "Bala Updated",
        email: "bala.updated@gmail.com",
        phonenumber: "6379293632",
      },
    });
    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body).toEqual({ message: "User not found" });
  });

  test("deletes an existing user and reports a repeated delete", async () => {
    const deletedResponse = await request(app).delete(
      `/api/user/${createdUserId}`
    );
    const repeatedDeleteResponse = await request(app).delete(
      `/api/user/${createdUserId}`
    );

    expect(deletedResponse.status).toBe(200);
    expect(deletedResponse.body.message).toBe("User deleted successfully");
    expect(deletedResponse.body.users).toHaveLength(2);
    expect(
      deletedResponse.body.users.some((user) => user.id === createdUserId)
    ).toBe(false);
    expect(repeatedDeleteResponse.status).toBe(404);
    expect(repeatedDeleteResponse.body).toEqual({ message: "User not found" });
  });
});