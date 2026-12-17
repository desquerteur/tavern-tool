import { FEATS } from "../data/feats";
import type { RulesEngine } from "../rules/types";
import { term } from "./terms";

/** Free-form values can coincide with unrelated glossary entries. Only localize catalog members. */
export function characterText(rules: RulesEngine, kind: "className" | "subclass" | "species" | "feat", name: string, parent?: string) {
  const official = kind === "className" ? rules.classes.some(c => c.name === name)
    : kind === "subclass" ? !!parent && rules.subclassOf(parent) === name
    : kind === "species" ? rules.species.some(s => s.name === name)
    : rules.feats.some(f => f.name === name) || (rules.id === "5e-2024" && FEATS.some(f => f.name === name));
  return official ? term(name, rules.id) : name;
}
