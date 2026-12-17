// Vite exposes the same TSX parser used by our build. Check source, not a few rendered routes.
import { parseSync } from "vite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const attributes = new Set(["aria-label", "aria-description", "title", "placeholder", "alt", "aria-valuetext"]);
const neutral = new Set(["Tavern Tool", "Feedback", "Initiative", "DE", "EN", "Deutsch", "English", "Google", "E-Mail", "Status", "Google Drive", "Max Haniyeu (Azgaar)",
  "CC-BY-4.0", "Azgaar's Fantasy Map Generator", "(MIT).", "dice-box-threejs", "3D Dice (MIT).",
  "d", "G", ", CC-BY-4.0.", "(Wizards of the Coast).", "(optional)", "· SRD", "SRD", "· Wizards of the Coast ·"]);
const text = s => s.replace(/&(?:nbsp|amp|lt|gt|quot);/g, " ").trim().replace(/\s+/g, " ");
export function checkSource(path, source) {
  const { program, errors } = parseSync(path, source);
  const violations = errors.map(e => e.message);
  function report(n, label) {
    const line = source.slice(0, n.start).split("\n").length;
    violations.push(path + ":" + line + " " + label);
  }
  function literal(n, value) {
    const s = text(value);
    if (/\p{L}/u.test(s) && !neutral.has(s) && !/^(?:https?:\/\/|github\.com\/)/.test(s)) report(n, s);
  }
  function visible(n) {
    if (!n) return;
    if (n.type === "Literal" && typeof n.value === "string") literal(n, n.value);
    else if (n.type === "ConditionalExpression") { visible(n.consequent); visible(n.alternate); }
    else if (n.type === "LogicalExpression") visible(n.right);
    else if (n.type === "JSXExpressionContainer") visible(n.expression);
  }
  function walk(n) {
    if (!n || typeof n !== "object") return;
    if (n.type === "JSXText") literal(n, n.value);
    if (n.type === "JSXAttribute" && attributes.has(n.name.name)) visible(n.value);
    if (n.type === "JSXElement" || n.type === "JSXFragment") n.children.forEach(visible);
    if (n.type === "CallExpression" && n.callee.name === "tr") {
      const pair = n.arguments.slice(0, 2);
      if ((pair.length < 2 && pair[0]?.type !== "SpreadElement") ||
        pair.some(v => v.type === "Literal" && (typeof v.value !== "string" || !v.value.trim()))) {
        report(n, "Incomplete tr(de, en) pair");
      }
    }
    for (const child of Object.values(n)) if (typeof child === "object") walk(child);
  }
  walk(program);
  return violations;
}
export function checkTree(root = "src") {
  return readdirSync(root, { recursive: true }).filter(file => file.endsWith(".tsx")).flatMap(file => {
    const path = join(root, file);
    return checkSource(path, readFileSync(path, "utf8"));
  });
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const errors = checkTree();
  if (errors.length) {
    console.error(errors.join("\n"));
    console.error(errors.length + " unlocalized UI strings");
    process.exitCode = 1;
  } else console.log("Bilingual JSX checks passed.");
}
