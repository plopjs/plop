import fs from "fs";
import path from "path";
import nodePlop from "../../src/index.js";
import { setupMockPath } from "../helpers/path.js";

const { clean, testSrcPath, mockPath } = setupMockPath(import.meta.url);

describe("append", function () {
  afterEach(clean);

  let plop;
  let makeList;
  let appendToList;

  beforeEach(async () => {
    plop = await nodePlop(`${mockPath}/plopfile.js`);
    makeList = plop.getGenerator("make-list");
    appendToList = plop.getGenerator("append-to-list");
  });

  test("Check if list has been created", async function () {
    await makeList.runActions({ listName: "test" });
    const filePath = path.resolve(testSrcPath, "test.txt");
    expect(fs.existsSync(filePath)).toBe(true);
  });

  test("Check if entry will be appended", async function () {
    await makeList.runActions({ listName: "list1" });
    await appendToList.runActions({
      listName: "list1",
      name: "Marco",
      allowDuplicates: false,
    });
    await appendToList.runActions({
      listName: "list1",
      name: "Polo",
      allowDuplicates: false,
    });
    const filePath = path.resolve(testSrcPath, "list1.txt");
    const content = fs.readFileSync(filePath).toString();

    expect((content.match(/Marco1/g) || []).length).toBe(1);
    expect((content.match(/Polo1/g) || []).length).toBe(1);
    expect((content.match(/Marco2/g) || []).length).toBe(1);
    expect((content.match(/Polo2/g) || []).length).toBe(1);
  });

  test("Check if duplicates get filtered", async function () {
    await makeList.runActions({ listName: "list2" });

    await appendToList.runActions({
      listName: "list2",
      name: "Marco",
      allowDuplicates: false,
    });
    await appendToList.runActions({
      listName: "list2",
      name: "Polo",
      allowDuplicates: false,
    });
    await appendToList.runActions({
      listName: "list2",
      name: "Marco",
      allowDuplicates: false,
    });
    const filePath = path.resolve(testSrcPath, "list2.txt");
    const content = fs.readFileSync(filePath).toString();

    expect((content.match(/Marco1/g) || []).length).toBe(1);
    expect((content.match(/Polo1/g) || []).length).toBe(1);
    expect((content.match(/Marco2/g) || []).length).toBe(1);
    expect((content.match(/Polo2/g) || []).length).toBe(1);
  });

  test.each([
    {
      name: "square brackets in the template",
      template: '"list": [ "element-list" ];',
      otherEntry: '"other": [];',
    },
    {
      name: "a dot in the template",
      template: "item.js",
      otherEntry: "itemXjs",
    },
    {
      name: "parentheses in the template",
      template: "call()",
      otherEntry: "call",
    },
    {
      name: "a square bracket separator",
      template: "entry",
      otherEntry: "other",
      separator: "[",
    },
  ])(
    "filters literal duplicates with $name",
    async ({ template, otherEntry, separator = "\n" }) => {
      await makeList.runActions({ listName: "literal" });
      const filePath = path.resolve(testSrcPath, "literal.txt");
      const prefix = `${separator}${template}\n-- APPEND ITEMS HERE --`;
      fs.writeFileSync(
        filePath,
        prefix +
          separator +
          otherEntry +
          separator +
          template +
          separator +
          template,
      );

      const generator = plop.setGenerator("append-literal", {
        actions: [
          {
            type: "append",
            path: "src/literal.txt",
            pattern: /-- APPEND ITEMS HERE --/,
            template,
            separator,
          },
        ],
      });

      for (let run = 0; run < 2; run++) {
        const result = await generator.runActions({});
        expect(result.failures).toEqual([]);
        expect(fs.readFileSync(filePath, "utf8")).toBe(
          prefix + separator + template + separator + otherEntry,
        );
      }
    },
  );

  test("Check if duplicates are kept, if allowed", async function () {
    await makeList.runActions({ listName: "list3" });
    await appendToList.runActions({
      listName: "list3",
      name: "Marco",
      allowDuplicates: true,
    });
    await appendToList.runActions({
      listName: "list3",
      name: "Polo",
      allowDuplicates: true,
    });
    await appendToList.runActions({
      listName: "list3",
      name: "Marco",
      allowDuplicates: true,
    });
    const filePath = path.resolve(testSrcPath, "list3.txt");
    const content = fs.readFileSync(filePath).toString();

    expect((content.match(/Marco1/g) || []).length).toBe(2);
    expect((content.match(/Polo1/g) || []).length).toBe(1);
    expect((content.match(/Marco2/g) || []).length).toBe(2);
    expect((content.match(/Polo2/g) || []).length).toBe(1);
  });

  test("Check if duplicates are only removed below the pattern", async function () {
    await makeList.runActions({ listName: "list4" });

    await appendToList.runActions({
      listName: "list4",
      name: "Plop",
      allowDuplicates: false,
    });
    await appendToList.runActions({
      listName: "list4",
      name: "Polo",
      allowDuplicates: false,
    });
    await appendToList.runActions({
      listName: "list4",
      name: "Plop",
      allowDuplicates: false,
    });
    const filePath = path.resolve(testSrcPath, "list4.txt");
    const content = fs.readFileSync(filePath).toString();

    expect((content.match(/Plop1/g) || []).length).toBe(1);
    expect((content.match(/Polo1/g) || []).length).toBe(1);
    expect((content.match(/Plop2/g) || []).length).toBe(1);
    expect((content.match(/Polo2/g) || []).length).toBe(1);

    // there's a plop at the top
    expect((content.match(/Plop/g) || []).length).toBe(3);
  });
  test("appends literal dollar sequences after every pattern match", async function () {
    await makeList.runActions({ listName: "literal" });
    const filePath = path.resolve(testSrcPath, "literal.txt");
    const template = "$` $' $& $1 $$";
    fs.writeFileSync(filePath, "marker A\nmarker B");

    const generator = plop.setGenerator("append-dollar-sequences", {
      actions: [
        {
          type: "append",
          path: "src/literal.txt",
          pattern: /marker ([AB])/g,
          template,
          unique: false,
        },
      ],
    });
    const result = await generator.runActions({});

    expect(result.failures).toHaveLength(0);
    expect(fs.readFileSync(filePath, "utf8")).toBe(
      `marker A\n${template}\nmarker B\n${template}`,
    );
  });

  describe("with a literal file", function () {
    let filePath;

    beforeEach(async () => {
      await makeList.runActions({ listName: "literal" });
      filePath = path.resolve(testSrcPath, "literal.txt");
    });

    const append = (content, config, data = {}) => {
      fs.writeFileSync(filePath, content);
      return appendAgain(config, data);
    };
    const appendAgain = (config, data = {}) =>
      plop
        .setGenerator("append-to-literal", {
          actions: [{ type: "append", path: "src/literal.txt", ...config }],
        })
        .runActions(data);
    const read = () => fs.readFileSync(filePath, "utf8");

    test("keeps an identical section above the pattern", async function () {
      const config = { pattern: /MARK/, template: "entry" };
      const result = await append("\nentry\nMARK\nentry", config);

      expect(result.failures).toEqual([]);
      expect(read()).toBe("\nentry\nMARK\nentry");
    });

    // each case is run twice: running a generator again must not add copies
    test.each([
      {
        name: "every section with a global pattern",
        content: "top\nentry\nMARK\nMARK\nentry\nlast",
        config: { pattern: /MARK/g },
        expected: "top\nentry\nMARK\nentry\nMARK\nentry\nlast",
      },
      {
        name: "sections with different content",
        content: "MARK\nx\nMARK\ny",
        config: { pattern: /MARK/g },
        expected: "MARK\nentry\nx\nMARK\nentry\ny",
      },
      {
        name: "the first section with a non-global pattern",
        content: "MARK\nMARK\nlast",
        config: { pattern: /MARK/ },
        expected: "MARK\nentry\nMARK\nlast",
      },
      {
        name: "all sections with a string pattern",
        content: "MARK\nentry\nMARK\nentry\nother",
        config: { pattern: "MARK" },
        expected: "MARK\nentry\nMARK\nother",
      },
      {
        name: "sections found with capture groups",
        content: "(MARK1)\n(MARK2)\nlast",
        config: { pattern: /\((MARK)(\d)(x)?\)/g },
        expected: "(MARK1)\nentry\n(MARK2)\nentry\nlast",
      },
      {
        name: "the whole file when the pattern is its end",
        content: "entry\nother\nentry",
        config: { pattern: /$/ },
        expected: "entry\nother\nentry",
      },
    ])(
      "keeps entries unique in $name",
      async ({ content, config, expected }) => {
        const action = { template: "entry", ...config };
        await append(content, action);
        expect(read()).toBe(expected);

        await appendAgain(action);
        expect(read()).toBe(expected);
      },
    );

    test.each([
      ["a string", "MARK"],
      ["a regular expression", /MARK/],
      ["a global regular expression", /MARK/g],
    ])(
      "leaves the file alone when %s pattern is not found",
      async function (_, pattern) {
        const content = "first\nentry\nlast";
        await append(content, { pattern, template: "entry" });

        expect(read()).toBe(content);
      },
    );

    test.each([
      ["entry", "entry2"],
      ["foo", "foo-bar"],
      ["item.js", "item.js.map"],
      ["src/a", "src/a/b"],
      ["caf", "café"],
    ])("adds %s when %s already exists", async function (template, longer) {
      const config = { pattern: /MARK/, template };
      const expected = `MARK\n${template}\n${longer}\nlast`;
      await append(`MARK\n${longer}\nlast`, config);
      expect(read()).toBe(expected);

      await appendAgain(config);
      expect(read()).toBe(expected);
    });

    test.each([
      {
        name: "a formatter added a semicolon",
        content: "MARK\nlet a;",
        config: { template: "let a" },
        expected: "MARK\nlet a;",
      },
      {
        name: "the entry ends an inline list",
        content: "[MARK, a, b]",
        config: { template: "b", separator: ", " },
        expected: "[MARK, b, a]",
      },
      {
        name: "the separator is empty",
        content: "MARKabab",
        config: { template: "ab", separator: "" },
        expected: "MARKab",
      },
      {
        name: "the separator is a letter",
        content: "MARKxaxa",
        config: { template: "a", separator: "x" },
        expected: "MARKxa",
      },
    ])(
      "still finds the duplicate when $name",
      async ({ content, config, expected }) => {
        await append(content, { pattern: /MARK/, ...config });

        expect(read()).toBe(expected);
      },
    );

    test("removes duplicates that contain both regex and dollar characters", async function () {
      const template = "$& $1 [a-z]+ (x|y) \\d $$ item.js";
      const config = { pattern: /MARK/, template };

      for (const content of ["MARK\n$' kept $$", null]) {
        const result = content
          ? await append(content, config)
          : await appendAgain(config);
        expect(result.failures).toEqual([]);
        expect(read()).toBe(`MARK\n${template}\n$' kept $$`);
      }
    });

    test("treats special characters from answers as literal text", async function () {
      const config = { pattern: /MARK/, template: "import {{{name}}};" };
      const data = { name: "$& [id].(group)" };
      await append("MARK\nlast", config, data);
      await appendAgain(config, data);

      expect(read()).toBe("MARK\nimport $& [id].(group);\nlast");
    });

    test("removes duplicates when no pattern is given", async function () {
      await append("first\n[x]\nlast", { template: "[x]" });

      expect(read()).toBe("first\nlast\n[x]");
    });

    test("supports patterns with capture groups", async function () {
      await append("// (MARK)\nentry\nlast", {
        pattern: /\/\/ \((MARK)\)/,
        template: "entry",
      });

      expect(read()).toBe("// (MARK)\nentry\nlast");
    });

    test("reads special characters from a template file", async function () {
      const template = "$& [{{name}}]";
      fs.writeFileSync(path.resolve(testSrcPath, "entry.hbs"), template);
      const config = { pattern: /MARK/, templateFile: "src/entry.hbs" };
      await append("MARK", config, { name: "a" });
      await appendAgain(config, { name: "a" });

      expect(read()).toBe("MARK\n$& [a]");
    });
  });

  test("Check that a missing file is reported and not created", async function () {
    const result = await appendToList.runActions({
      listName: "missing",
      name: "Marco",
    });

    expect(result.changes).toHaveLength(0);
    expect(result.failures[0].error).toBe("File does not exist");
    expect(fs.existsSync(path.resolve(testSrcPath, "missing.txt"))).toBe(false);
  });

  test("Check that an invalid path is reported", async function () {
    const result = await plop
      .setGenerator("append-invalid", {
        actions: [{ type: "append", path: "", template: "x" }],
      })
      .runActions({});

    expect(result.failures[0].error).toBe('Invalid path ""');
  });
});
