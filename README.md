# zicab

zicab is a TypeScript utility that inspects YAML documents for schema hint issues and returns a precise exit code.

zicab - schema hint for YAML documents, in TypeScript

## More docs

- [Usage](./USAGE.md)
- [Design](./DESIGN.md)
- [Releases](https://github.com/gomyx/zicab/releases)
- [Wiki](https://github.com/gomyx/zicab/wiki)

## Getting it

```sh
npm install github:gomyx/zicab
```

Single file, standard library only. Works on Node 20 or newer.

## Running it

```sh
npx zicab sample.yaml
```

From code:

```ts
import { run } from "./index";

process.exitCode = run(["--write", "sample.yaml"]);
```

Exit codes: 0 clean, 1 findings, 2 unreadable input.

## Flags

| Option | Effect |
|---|---|
| `--limit N` | inspect at most N documents |
| `--silent` | suppress output; rely on the exit code |
| `-` | read from stdin |
| `--fail-fast` | stop at the first finding |
| `--format ndjson` | one JSON object per finding |

## Motivation

It is easy to assume this is solved. It is not: merge keys (<<) are a 1.1 extension that some 1.2 parsers drop, while a document can hold several streams separated by ---.

## What it catches

- The Norway problem: unquoted NO, off and y become booleans under YAML 1.1.
- Tabs are not allowed for indentation, only spaces.
- Anchors and aliases can expand exponentially (the billion laughs pattern).

## Questions

**How big can inputs be?**
Inputs are processed document by document, so size is bounded by disk, not memory.

**Why one file?**
So it can be vendored into a repo and reviewed in a few minutes.

**Will it modify my YAML documents?**
No. `--write` creates a separate file and leaves the original alone.

**Does it work in pipelines?**
That is the main use. Check the exit code, or parse the ndjson.


## Helping out

Patches with a fixture are easy to merge.

## Notes on YAML documents

Merge keys (<<) are a 1.1 extension that some 1.2 parsers drop. A document can hold several streams separated by ---. The Norway problem: unquoted NO, off and y become booleans under YAML 1.1. Tabs are not allowed for indentation, only spaces. Anchors and aliases can expand exponentially (the billion laughs pattern). YAML 1.1 and 1.2 disagree on octal literals and boolean spellings.

## Sample output

```
zicab [pass] document #1: merge keys (<<) are a 1.1 extension that some 1.2 parsers dr
zicab [note] document #2: a document can hold several streams separated by ---
zicab [pass] document #3: the Norway problem: unquoted NO, off and y become booleans u
zicab [pass] document #4: tabs are not allowed for indentation, only spaces
zicab [repair] document #5: anchors and aliases can expand exponentially (the billion la
zicab [repair] document #6: YAML 1.1 and 1.2 disagree on octal literals and boolean spel
zicab [note] document #7: merge keys (<<) are a 1.1 extension that some 1.2 parsers dr
zicab [pass] document #8: a document can hold several streams separated by ---
```

## Tests

Each rule has a fixture under tests/ and an expected report; the runner diffs them exactly. A fixed bug gets a new fixture.
