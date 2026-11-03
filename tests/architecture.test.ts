import assert from "node:assert/strict";
import test from "node:test";
import { ESLint } from "eslint";
const eslint = new ESLint();
async function isRestricted(filePath: string, source: string) {
  const [result] = await eslint.lintText(`import "${source}";`, { filePath });
  return result.messages.some(
    (message) => message.ruleId === "no-restricted-imports",
  );
}
test("architecture boundaries reject framework and outer-layer imports including relative paths", async () => {
  for (const source of [
    "react",
    "next/navigation",
    "../../infrastructure/repositories/static-dashboard-repository",
    "@/features/dashboard/presentation/types/summary-topic",
    "@/config/repositories",
  ]) {
    assert.equal(
      await isRestricted(
        "src/features/dashboard/domain/boundary-check.ts",
        source,
      ),
      true,
      source,
    );
  }
  for (const source of [
    "../../infrastructure/repositories/static-dashboard-repository",
    "@/features/dashboard/presentation/types/summary-topic",
  ]) {
    assert.equal(
      await isRestricted(
        "src/features/dashboard/application/boundary-check.ts",
        source,
      ),
      true,
      source,
    );
  }
  assert.equal(
    await isRestricted(
      "src/shared/domain/boundary-check.ts",
      "@/features/dashboard/domain/calculations",
    ),
    true,
  );
});
test("architecture boundaries allow inward dependencies and React in shared UI", async () => {
  assert.equal(
    await isRestricted(
      "src/features/team-usage/domain/boundary-check.ts",
      "@/shared/domain/print-usage",
    ),
    false,
  );
  assert.equal(
    await isRestricted(
      "src/features/dashboard/application/boundary-check.ts",
      "../domain/calculations",
    ),
    false,
  );
  assert.equal(
    await isRestricted("src/shared/components/ui/boundary-check.tsx", "react"),
    false,
  );
});

test("shared domain rejects frameworks and UI as well as feature dependencies", async () => {
  for (const source of [
    "react",
    "next/navigation",
    "../components/ui/button",
    "@/shared/components/ui/button",
    "@/features/dashboard/domain/calculations",
  ]) {
    assert.equal(
      await isRestricted("src/shared/domain/boundary-check.ts", source),
      true,
      source,
    );
  }
});
