import fs from "node:fs";
const path = "visual-validation.md";
const text = fs.readFileSync(path, "utf8");
fs.writeFileSync(path, text.replace(/\x02/g, "*").replace(/\x0b/g, "*"));
