const fs = require("fs");
const path = require("path");

const p = path.join(__dirname, "..", "public", "index.html");
let h = fs.readFileSync(p, "utf8");
const tag = '<script src="/lab-integration.js"></script>';
if (h.includes("lab-integration.js")) {
  console.log("Đã có lab-integration.js");
  process.exit(0);
}
if (h.includes("</body></html>")) {
  h = h.replace("</body></html>", `${tag}</body></html>`);
} else {
  h += tag;
}
fs.writeFileSync(p, h);
console.log("Đã chèn", tag);
