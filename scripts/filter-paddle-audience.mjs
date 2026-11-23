#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { paddleCsvRows } from "./paddle-csv.mjs";

const usage = "Usage: node scripts/filter-paddle-audience.mjs <audience.csv> <email> [email ...]";
const normalize = (value) => value.trim().toLowerCase();

function* matchingRows(source, emails) {
  const rows = paddleCsvRows(source);
  const header = rows.next().value;
  const columns = header?.fields.map(normalize) ?? [];
  const index = columns.indexOf("email");
  if (index < 0 || index !== columns.lastIndexOf("email")) {
    throw new Error("The CSV header must contain exactly one email column.");
  }
  yield header.raw + "\r\n";
  let record = 1;
  for (const { fields, raw } of rows) {
    record++;
    if (fields.length !== columns.length) {
      throw new Error(`Unexpected column count in CSV record ${record}.`);
    }
    if (emails.has(normalize(fields[index]))) yield raw + "\r\n";
  }
}

async function main([path, ...addresses]) {
  if (path === "--help" || path === "-h") {
    console.log(usage + "\nWrite rows with matching email addresses to stdout, ignoring case.");
    return;
  }
  if (!path || !addresses.length) throw new Error(usage);
  const emails = new Set(addresses.map(normalize));
  if (emails.has("")) throw new Error("Supply a nonempty email address for each match.");
  const source = await readFile(path, "utf8");
  await pipeline(matchingRows(source, emails), process.stdout);
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
