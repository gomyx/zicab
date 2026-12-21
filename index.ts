// zicab - schema hint for YAML documents, in TypeScript
import { readFileSync } from "node:fs";

const NAME = "zicab";
const NOUN = "document";

export function splitUnits(text: string): string[] {
  const chunks = text.split(/^---[ \t]*\r?$\n?/m);
  if (chunks.length > 1 && chunks[0].trim() === "") chunks.shift();
  return chunks.filter((chunk, i) => chunks.length === 1 ? chunk.trim() !== "" : true);
}

function linesOf(unit: string): string[] {
  return unit.split("\n");
}

const KEY_LINE = /^(\s*)(?:-\s+)?([^\s#:][^:]*?)\s*:(?:\s|$)/;

export function checkSchemaHint(unit: string, n: number, units: string[]): string | null {
  if (n !== 0) return null;
  const hinted = linesOf(unit).some((l) => /^#\s*yaml-language-server:\s*\$schema=/.test(l));
  return hinted ? null : "no '# yaml-language-server: $schema=' hint at the top";
}

const NORWAY = /^(\s*(?:-\s+|[^\s#:][^:]*:\s+))(yes|no|on|off|y|n)(\s*(?:#.*)?)$/i;

export function checkNorwayGuard(unit: string, n: number, units: string[]): string | null {
  const lines = linesOf(unit);
  for (let i = 0; i < lines.length; i++) {
    const m = NORWAY.exec(lines[i]);
    if (m) return `unquoted ${m[2]} at line ${i + 1} becomes a boolean under YAML 1.1; quote it`;
  }
  return null;
}

export function fixNorwayGuard(unit: string): string {
  return linesOf(unit).map((l) => l.replace(NORWAY, '$1"$2"$3')).join("\n");
}

export const RULES: [string, (unit: string, n: number, units: string[]) => string | null][] = [
  ["schema_hint", checkSchemaHint],
  ["norway_guard", checkNorwayGuard],
];

const USAGE = "usage: zicab [options] <file | ->";

function readSource(path: string): string {
  return readFileSync(path === "-" ? 0 : path, "utf8");
}

export function run(args: string[]): number {
  const paths: string[] = [];
  for (const arg of args) {
    if (arg.startsWith("-") && arg !== "-") {
      console.error(`${NAME}: unknown option ${arg}`);
      return 2;
    }
    paths.push(arg);
  }
  if (paths.length !== 1) {
    console.error(USAGE);
    return 2;
  }
  let text: string;
  try {
    text = readSource(paths[0]);
  } catch (exc) {
    console.error(`${NAME}: cannot read ${paths[0]}: ${(exc as Error).message}`);
    return 2;
  }
  const units = splitUnits(text);
  let found = 0;
  units.forEach((unit, n) => {
    for (const [, check] of RULES) {
      const message = check(unit, n, units);
      if (message) {
        found++;
        console.log(`${NAME} [note] ${NOUN} #${n + 1}: ${message}`);
      }
    }
  });
  return found ? 1 : 0;
}

if (/[\\/]index\.ts$/.test(process.argv[1] ?? "")) {
  process.exitCode = run(process.argv.slice(2));
}
