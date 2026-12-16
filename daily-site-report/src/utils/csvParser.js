// Splits a single CSV line into fields while keeping commas inside double quotes intact
export function parseCSVLine(line) {
  // Collects each parsed column value for this row
  const values = [];
  // Builds characters for the current column cell
  let current = "";
  // Tracks whether our cursor is currently inside "..." quotes
  let inQuotes = false;

  // Walk through the CSV line character by character
  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    // Case 1: Found a double-quote character
    if (char === '"') {
      // Escaped quote inside a quoted string ("") -> add a literal quote and skip the pair
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        // Opening or closing quote -> flip quote state without adding the quote mark itself
        inQuotes = !inQuotes;
      }
    // Case 2: Comma outside quotes marks the end of this column cell
    } else if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
    // Case 3: Any regular character (including commas inside quotes) gets added to current cell
    } else {
      current += char;
    }
  }

  // Push the final column cell after the loop ends
  values.push(current);
  return values;
}

// Parses full CSV text into an array of row objects (empty cells become "", D-007)
export function parseCSV(text) {
  // Strip UTF-8 BOM marker if present at the very beginning of the file
  const cleanText = text.replace(/^\uFEFF/, "");
  // Split into lines (handling both Windows \r\n and Unix \n) and drop blank lines
  const lines = cleanText.split(/\r?\n/).filter((line) => line.trim() !== "");

  // Guard: return an empty list if the CSV has no rows at all
  if (lines.length === 0) return [];

  // First line contains column headers -> split and trim whitespace from each header name
  const headers = parseCSVLine(lines[0]).map((h) => h.trim());

  // Convert each remaining data line into a key-value object using the headers array
  return lines.slice(1).map((line) => {
    const values = parseCSVLine(line);
    const row = {};

    // Map each header name to its matching cell value (default missing cells to "")
    headers.forEach((header, index) => {
      row[header] = (values[index] ?? "").trim();
    });

    return row;
  });
}