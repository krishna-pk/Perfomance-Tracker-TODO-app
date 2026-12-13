const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-with-at-least-32-characters";
const authMiddleware = require("../middleware/authMiddleware");

const responseStub = () => ({
    statusCode: 200,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    }
});

test("rejects requests without an authentication cookie", () => {
    const req = { cookies: {} };
    const res = responseStub();
    let nextCalled = false;

    authMiddleware(req, res, () => { nextCalled = true; });

    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);
});

test("accepts a valid authentication cookie and attaches its user claims", () => {
    const token = jwt.sign({ userId: 42, email: "person@example.com" }, process.env.JWT_SECRET);
    const req = { cookies: { todo_token: token } };
    const res = responseStub();
    let nextCalled = false;

    authMiddleware(req, res, () => { nextCalled = true; });

    assert.equal(nextCalled, true);
    assert.equal(req.user.userId, 42);
});

test("rejects an invalid authentication cookie", () => {
    const req = { cookies: { todo_token: "not-a-valid-token" } };
    const res = responseStub();
    let nextCalled = false;

    authMiddleware(req, res, () => { nextCalled = true; });

    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);
});
