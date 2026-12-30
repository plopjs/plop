import nodePlop from "../../src/index.js";
import { setupMockPath } from "../helpers/path.js";
const { clean } = setupMockPath(import.meta.url);

describe("addMany-invalid-template-files", function () {
  afterEach(clean);

  let plop;
  beforeAll(async () => {
    plop = await nodePlop();
  });

  const runAddMany = async (action) => {
    plop.setGenerator("invalid-template-files", {
      actions: [{ type: "addMany", destination: "src", ...action }],
    });
    return plop.getGenerator("invalid-template-files").runActions({});
  };

  test("missing templateFiles fails with a clear message", async function () {
    const { changes, failures } = await runAddMany({});

    expect(changes.length).toBe(0);
    expect(failures.length).toBe(1);
    expect(failures[0].error).toBe(
      "Invalid templateFiles undefined (addMany requires a glob string or an array of glob strings)",
    );
  });

  test("templateFile instead of templateFiles hints at the typo", async function () {
    const { failures } = await runAddMany({
      templateFile: "plop-templates/**/*",
    });

    expect(failures.length).toBe(1);
    expect(failures[0].error).toBe(
      'Invalid templateFiles undefined (addMany uses "templateFiles", not "templateFile")',
    );
  });

  test("empty and non-string templateFiles are rejected", async function () {
    for (const templateFiles of ["", [], ["a/*", 42]]) {
      const { failures } = await runAddMany({ templateFiles });

      expect(failures.length).toBe(1);
      expect(failures[0].error).toBe(
        `Invalid templateFiles ${JSON.stringify(templateFiles)} (addMany requires a glob string or an array of glob strings)`,
      );
    }
  });

  test("a function returning nothing is rejected", async function () {
    const { failures } = await runAddMany({ templateFiles: () => undefined });

    expect(failures.length).toBe(1);
    expect(failures[0].error).toMatch(/^Invalid templateFiles undefined/);
  });
});
