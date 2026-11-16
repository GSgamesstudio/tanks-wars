import fs from "node:fs";

const inputPath = "data.csv";
const source = fs.readFileSync(inputPath, "utf8");
const lineEnding = source.includes("\r\n") ? "\r\n" : "\n";
const baseMass = { "ЛТ": 34, "СТ": 52, "ТТ": 72, "ПТ": 60, "ПТ-САУ": 60, "САУ": 48, "КТ": 25, "БТР": 20 };

function parseCsvRow(line) {
  const cells = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(cell);
      cell = "";
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

let filled = 0;
const lines = source.split(/\r?\n/).map((line, index) => {
  if (!line) return line;
  const cells = parseCsvRow(line);
  if (cells.length !== 35 && cells.length !== 36) {
    throw new Error(`CSV row ${index + 1}: expected 35 or 36 columns, got ${cells.length}`);
  }
  if (cells.length === 36 && cells[35].trim()) return line;

  const tier = Number(cells[7]);
  if (!Number.isInteger(tier) || tier < 1 || tier > 11) {
    return cells.length === 35 ? `${line},` : line;
  }
  const classMass = baseMass[cells[14].trim().toUpperCase()] || 45;
  const size = Math.min(5, Math.max(1, Number(cells[30]) || 3));
  const tierFactor = 0.12 + (tier - 1) * 0.088;
  const sizeFactor = 0.75 + size / 12;
  const mass = Math.max(3, Math.round(classMass * tierFactor * sizeFactor * 10) / 10);
  const massCell = Number.isInteger(mass) ? String(mass) : `"${String(mass).replace(".", ",")}"`;
  filled += 1;
  return `${line}${cells.length === 35 ? "," : ""}${massCell}`;
});

fs.writeFileSync(inputPath, lines.join(lineEnding), "utf8");
console.log(`Filled game balance mass (tonnes) for ${filled} tanks.`);
