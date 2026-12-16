const assert = require("node:assert/strict");
const test = require("node:test");
const { z } = require("zod");
const Student = require("../src/models/Student");
const errorMiddleware = require("../src/middleware/errorMiddleware");
const validate = require("../src/middleware/validate");
const getPagination = require("../src/utils/pagination");

const response = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("pagination defaults and caps page size", () => {
  assert.deepEqual(getPagination({}), { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(getPagination({ page: "0", limit: "500" }), {
    page: 1,
    limit: 100,
    skip: 0,
  });
});

test("validation middleware replaces body with parsed data", () => {
  const req = { body: { count: "3" } };
  let continued = false;

  validate(z.object({ count: z.coerce.number() }))(
    req,
    response(),
    () => {
      continued = true;
    }
  );

  assert.deepEqual(req.body, { count: 3 });
  assert.equal(continued, true);
});

test("validation middleware returns existing field-error shape", () => {
  const res = response();
  let continued = false;

  validate(z.object({ name: z.string() }))(
    { body: { name: 1 } },
    res,
    () => {
      continued = true;
    }
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Validation failed");
  assert.ok(res.body.errors.name);
  assert.equal(continued, false);
});

test("admin-created students may omit login passwords", async () => {
  const student = new Student({ fullName: "Library Student", phone: "5550100" });

  await assert.doesNotReject(student.validate());
  assert.equal(student.password, null);
});

test("production errors do not expose internal messages", () => {
  const oldEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  try {
    const res = response();
    const originalConsoleError = console.error;
    let loggedError;
    console.error = (error) => {
      loggedError = error;
    };

    try {
      errorMiddleware(
        new Error("database credentials leaked"),
        {},
        res,
        () => {}
      );
      assert.equal(res.statusCode, 500);
      assert.equal(res.body.message, "Internal server error");
      assert.equal(loggedError.message, "database credentials leaked");
    } finally {
      console.error = originalConsoleError;
    }
  } finally {
    if (oldEnvironment === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = oldEnvironment;
    }
  }
});
