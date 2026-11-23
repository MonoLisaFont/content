export function* paddleCsvRows(source) {
  if (typeof source !== "string" || /[\u0000\uFFFD]/u.test(source)) {
    throw new Error("Expected a UTF-8 CSV text file.");
  }
  const input = source.replace(/^\uFEFF/, "");
  const headerLine = input
    .trimStart()
    .split(/[\r\n]/, 1)[0]
    .replace(/"(?:[^"]|"")*"/g, "");
  const delimiter =
    (headerLine.match(/;/g)?.length || 0) > (headerLine.match(/,/g)?.length || 0) ? ";" : ",";
  let rowStart = 0;
  let fields = [];
  let field = "";
  let quoted = false;
  let closedQuote = false;
  for (let i = 0; i <= input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === undefined) throw new Error("Unterminated quoted CSV field.");
      if (char !== '"') field += char;
      else if (input[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closedQuote = true;
      }
    } else if (char === delimiter) {
      fields.push(field.trim());
      field = "";
      closedQuote = false;
    } else if (char === undefined || char === "\r" || char === "\n") {
      if (fields.length || field.trim() || closedQuote) {
        fields.push(field.trim());
        yield { fields, raw: input.slice(rowStart, i) };
      }
      if (char === "\r" && input[i + 1] === "\n") i++;
      rowStart = i + 1;
      fields = [];
      field = "";
      closedQuote = false;
    } else if (char === '"' && !field && !closedQuote) {
      quoted = true;
    } else if (closedQuote && /[ \t]/.test(char)) {
      continue;
    } else if (closedQuote || char === '"') {
      throw new Error("Unexpected character in a quoted CSV field.");
    } else {
      field += char;
    }
  }
}
