import { supabase } from "./supabase.js";
import { emptyData } from "./review.js";
export async function loadWorkspace(admin) {
  const result = emptyData();
  const tables = Object.keys(result).filter(
    (t) => admin || !t.startsWith("import_"),
  );
  await Promise.all(
    tables.map(async (table) => {
      // Paginate instead of silently truncating Supabase's default 1,000-row limit.
      for (let from = 0; ; from += 500) {
        const { data, error } = await supabase
          .from(table)
          .select("*")
          .order("id")
          .range(from, from + 499);
        if (error)
          throw new Error(
            `Unable to load ${table}. Check the staging schema and staff permissions.`,
          );
        result[table].push(...data);
        if (data.length < 500) break;
      }
    }),
  );
  return result;
}
export async function writeRow(table, row, update = false) {
  const query = update
    ? supabase.from(table).update(row).eq("id", row.id)
    : supabase.from(table).insert(row);
  const { data, error } = await query.select().single();
  if (error)
    throw new Error(
      "Save failed. Check your connection, staging schema, and staff permissions.",
    );
  return data;
}
