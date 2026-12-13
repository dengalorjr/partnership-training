// Scans data/exams/*.json and writes data/exams-index.json automatically.
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "data", "exams");
const seen = new Set(), list = [];
for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
  try {
    const e = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    if (!e.id) throw new Error("missing id");
    if (seen.has(e.id)) throw new Error("duplicate id " + e.id);
    seen.add(e.id); list.push({ id: e.id, file, order: Number(e.order) || 999 });
  } catch (err) { console.warn(`::warning file=data/exams/${file}::Skipped: ${err.message}`); }
}
list.sort((a, b) => a.order - b.order || a.file.localeCompare(b.file));
fs.writeFileSync(path.join(dir, "..", "exams-index.json"), JSON.stringify({ exams: list.map(({ id, file }) => ({ id, file })) }, null, 2));
console.log("Exams indexed:", list.map(e => e.id).join(", "));
