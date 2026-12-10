import express from "express";
import { afterAll, beforeAll, describe, expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

const app=express();
app.use(express.json());

const owner = "6b0e589525adc120c3243d32";
const testSecret = "unit-test-jwt-secret-that-is-long-enough";
const originalJwtSecret = process.env.JWT_SECRET;
const createTask = jest.fn();
let token;

jest.unstable_mockModule("../../models/Task.js", () => ({
    default: { create: createTask },
}));

const [{ default: taskRouter }, { default: requireAuth }] = await Promise.all([
    import("../../routes/tasks.js"),
    import("../../middleware/auth.js"),
]);

app.use('/api/tasks',requireAuth,taskRouter);

beforeAll(async () => {
    process.env.JWT_SECRET = testSecret; 
    token = jwt.sign(
        { role: "Member" },
        testSecret,
        { subject: owner, expiresIn: "1d" }
    );
    createTask.mockImplementation(async (task) => ({
        ...task,
        _id: "6b0e589525adc120c3243d33",
    }));
});

afterAll(() => {
    if (originalJwtSecret === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = originalJwtSecret;
    }
});
describe("Test task based API calls/paths",()=>{

          test("need to create a new task without error",async()=>{
            const response=await 
            request(app).
            post("/api/tasks/" ).
            set({"Authorization":`Bearer ${token}`}).
            send({
                "title":"task 1 from the test API",
                "owner":owner
            })

            expect(response.status).toBe(201);
            expect(response.body.title).toBe("task 1 from the test API");
            expect(response.body.userId).toBe(owner);
            expect(createTask).toHaveBeenCalledWith(
                expect.objectContaining({ title: "task 1 from the test API", userId: owner })
            );


          })

     test("Task title is missing/empty",()=>{

     })

     test("Auth header is missing",()=>{

     })

})