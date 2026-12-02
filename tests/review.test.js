import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCSV,
  classifyRow,
  emptyData,
  reviewStatus,
  privateFolder,
} from "../src/lib/review.js";

test("CSV preserves quoted commas, escaped quotes, blank row gaps, and logical worksheet rows", () => {
  const result = parseCSV(
    '\uFEFFfull_name,notes\r\n"Avery, Sample","line one\nline ""two"""\r\n\r\nJordan,OK\r\n',
  );
  assert.deepEqual(result.rows, [
    { cells: ["Avery, Sample", 'line one\nline "two"'], row: 2 },
    { cells: ["Jordan", "OK"], row: 4 },
  ]);
});
test("CSV rejects malformed and ambiguous inputs", () => {
  for (const csv of [
    "a,a\n1,2",
    "a,\n1,2",
    "a,b\n1",
    'a\n"unclosed',
    'a\n"closed"text',
    'a\nhe"llo',
  ])
    assert.throws(() => parseCSV(csv));
});
test("name overlap is manual review, never identity evidence", () => {
  const data = emptyData();
  data.clients = [
    {
      id: "one",
      full_name: "Avery Sample",
      primary_email: "first@example.com",
    },
  ];
  const r = classifyRow(
    { full_name: "Avery Sample", primary_email: "different@example.com" },
    data,
  );
  assert.equal(r.status, "manual_review");
  assert.match(r.reason, /Never merge/);
  assert.equal(data.clients.length, 1);
});
test("carrier and policy duplicate detection covers existing and same-batch records", () => {
  const row = {
    full_name: "Person",
    carrier: "Example Life",
    policy_number: "DEMO-01",
  };
  const data = emptyData();
  data.policies = [{ carrier: " example life ", policy_number: "demo-01" }];
  assert.match(classifyRow(row, data).reason, /duplicate/);
  assert.match(classifyRow(row, emptyData(), [row]).reason, /duplicate/);
  assert.equal(
    classifyRow({ ...row, carrier: "Different carrier" }, data).status,
    "manual_review",
  );
});
test("invalid inputs are flagged and new identities still require confirmation", () => {
  assert.equal(classifyRow({}, emptyData()).status, "invalid");
  assert.equal(
    classifyRow({ full_name: "Sample", primary_email: "broken" }, emptyData())
      .status,
    "invalid",
  );
  assert.match(
    classifyRow({ full_name: "Sample" }, emptyData()).reason,
    /confirm owner\/insured/,
  );
});
test("policy-only review never completes a client relationship", () => {
  const reviews = [
    {
      client_id: "one",
      reviewed_at: "2026-12-01",
      review_status: "in_progress",
    },
    {
      client_id: "one",
      policy_id: "p1",
      reviewed_at: "2026-12-02",
      review_status: "completed",
    },
  ];
  assert.equal(reviewStatus("one", reviews), "in_progress");
  assert.equal(reviewStatus("two", reviews), "not_started");
  assert.equal(reviews[0].reviewed_at, "2026-12-01");
});
test("private document references reject URLs and protocol-relative links", () => {
  assert.equal(privateFolder("/PSF Demo/Folder"), true);
  for (const value of [
    "https://terabox.com/s/example",
    "//example.com/path",
    "/folder\npath",
    null,
  ])
    assert.equal(privateFolder(value), false);
});
