// Fail when a non-test lib module, or one of its exports, has no comment.

import { readdirSync, readFileSync } from "node:fs";
import { relative, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));
const libDir = join(repo, "lib");
const problems = [];

for (const name of readdirSync(libDir)) {
  if (!name.endsWith(".ts") || name.endsWith(".test.ts")) {
    continue;
  }
  checkFile(join(libDir, name));
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.log(problem);
  }
  process.exit(1);
}

function checkFile(path) {
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  const display = relative(repo, path).replaceAll("\\", "/");
  const first = lines.find((line) => line.trim() !== "");
  if (!first || !isComment(first.trim())) {
    problems.push(`${display}:1: missing file comment`);
  }
  lines.forEach((line, index) => {
    if (!line.startsWith("export ")) {
      return;
    }
    if (!hasCommentAbove(lines, index)) {
      problems.push(`${display}:${index + 1}: ${exportName(line)}`);
    }
  });
}

function hasCommentAbove(lines, index) {
  const previous = previousCodeLine(lines, index - 1);
  return previous >= 0 && isComment(lines[previous].trim());
}

function previousCodeLine(lines, index) {
  let cursor = index;
  while (cursor >= 0 && lines[cursor].trim() === "") {
    cursor -= 1;
  }
  return cursor;
}

function isComment(line) {
  return (
    line.startsWith("//") || line.startsWith("/*") || line.startsWith("*") || line.endsWith("*/")
  );
}

function exportName(line) {
  const named = line.match(
    /^export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var|type|interface|enum)\s+([A-Za-z0-9_]+)/,
  );
  if (named) {
    return named[1];
  }
  return "export";
}
