export const checklistItems = [
  "Contact details verified",
  "Owner and insured confirmed",
  "Policies and key dates reviewed",
  "Documents reviewed",
];
export const emptyData = () => ({
  clients: [],
  policies: [],
  client_documents: [],
  policy_reviews: [],
  follow_up_tasks: [],
  import_batches: [],
  import_rows: [],
});
export const today = () => new Date().toLocaleDateString("en-CA");
export function reviewStatus(clientId, reviews) {
  return (
    reviews
      .filter((r) => r.client_id === clientId && !r.policy_id)
      .sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at))[0]
      ?.review_status || "not_started"
  );
}
export function privateFolder(value) {
  // Folder paths are references only. Never turn imported URLs into clickable links.
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\r\n]/.test(value)
  );
}
export function parseCSV(text) {
  const rows = [];
  let cells = [],
    cell = "",
    quoted = false,
    closedQuote = false,
    line = 1,
    record = 1;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (quoted) {
        quoted = false;
        closedQuote = true;
      } else if (cell === "" && !closedQuote) quoted = true;
      else throw new Error(`Unexpected quote on line ${line}.`);
    } else if (closedQuote && ![",", "\r", "\n"].includes(c))
      throw new Error(`Unexpected text after a quote on line ${line}.`);
    else if (c === "," && !quoted) {
      cells.push(cell);
      cell = "";
      closedQuote = false;
    } else if (c === "\n" && !quoted) {
      cells.push(cell.replace(/\r$/, ""));
      if (cells.some((v) => v.trim())) rows.push({ cells, row: record });
      cells = [];
      cell = "";
      closedQuote = false;
      line++;
      record++;
    } else {
      cell += c;
      if (c === "\n") line++;
    }
  }
  if (quoted) throw new Error("Unclosed quoted field.");
  cells.push(cell.replace(/\r$/, ""));
  if (cells.some((v) => v.trim())) rows.push({ cells, row: record });
  if (rows.length < 2)
    throw new Error("Include a header and at least one data row.");
  const headers = rows.shift().cells.map((v) => v.trim());
  if (headers.some((v) => !v) || new Set(headers).size !== headers.length)
    throw new Error("Column headings must be unique and nonempty.");
  if (rows.some((r) => r.cells.length !== headers.length))
    throw new Error("Some rows have a different column count from the header.");
  return { headers, rows };
}
const norm = (v) =>
  String(v || "")
    .trim()
    .toLowerCase();
export function classifyRow(mapped, data, preceding = []) {
  if (!mapped.full_name?.trim())
    return { status: "invalid", reason: "Client name is required." };
  if (
    mapped.primary_email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mapped.primary_email)
  )
    return { status: "invalid", reason: "Invalid email address." };
  const samePolicy = (p) =>
    norm(p.carrier) &&
    norm(p.carrier) === norm(mapped.carrier) &&
    norm(p.policy_number) &&
    norm(p.policy_number) === norm(mapped.policy_number);
  if (data.policies.some(samePolicy) || preceding.some(samePolicy))
    return {
      status: "manual_review",
      reason:
        "Possible duplicate carrier and policy number. Confirm identity manually.",
    };
  const samePerson = (p) =>
    (norm(mapped.primary_email) &&
      norm(mapped.primary_email) === norm(p.primary_email)) ||
    (norm(mapped.primary_phone) &&
      norm(mapped.primary_phone).replace(/\D/g, "") ===
        norm(p.primary_phone).replace(/\D/g, "")) ||
    norm(p.full_name) === norm(mapped.full_name);
  if (data.clients.some(samePerson) || preceding.some(samePerson))
    return {
      status: "manual_review",
      reason: "Name or contact overlap. Never merge on name alone.",
    };
  return {
    status: "manual_review",
    reason:
      "New person candidate; confirm owner/insured identities before promotion.",
  };
}
