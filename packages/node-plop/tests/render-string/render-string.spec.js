import nodePlop from "../../src/index.js";

// Pins the handlebars behavior that plop templates rely on, so that a
// handlebars upgrade cannot silently change generated files.
describe("render-string", function () {
  let plop;

  beforeEach(async () => {
    plop = await nodePlop();
  });

  test.each([
    ["nested properties", "{{user.name}}", "Ada"],
    ["array index", "{{list.[1]}}", "b"],
    ["missing values", "[{{nope}}{{nope.deeper}}]", "[]"],
    ["html escaping", "{{html}}", "&lt;a href&#x3D;&quot;x&quot;&gt;"],
    ["raw output", "{{{html}}}", '<a href="x">'],
    ["escaped mustaches", "\\{{name}}", "{{name}}"],
    ["comments", "a{{!-- {{hidden}} --}}b", "ab"],
    ["whitespace control", "a  {{~user.name~}}  b", "aAdab"],
    ["#if / else", "{{#if no}}yes{{else}}no{{/if}}", "no"],
    ["#if on an empty array", "{{#if empty}}yes{{else}}no{{/if}}", "no"],
    ["#unless", "{{#unless no}}shown{{/unless}}", "shown"],
    ["#with", "{{#with user}}{{name}}{{/with}}", "Ada"],
    [
      "#each over an array",
      "{{#each list}}{{@index}}{{this}}{{#unless @last}},{{/unless}}{{/each}}",
      "0a,1b",
    ],
    [
      "#each over an object",
      "{{#each user}}{{@key}}={{this}};{{/each}}",
      "name=Ada;age=36;",
    ],
    ["#each else", "{{#each empty}}x{{else}}none{{/each}}", "none"],
    ["parent context", "{{#each list}}{{../user.name}}{{/each}}", "AdaAda"],
    ["built-in helpers", "{{kebabCase 'fooBar'}}", "foo-bar"],
    ["subexpressions", "{{upperCase (camelCase 'foo-bar')}}", "FOOBAR"],
    [
      "standalone block lines are stripped",
      "[\n{{#each list}}\n  {{this}}\n{{/each}}\n]",
      "[\n  a\n  b\n]",
    ],
  ])("renders %s", (_, template, expected) => {
    const data = {
      user: { name: "Ada", age: 36 },
      list: ["a", "b"],
      empty: [],
      no: false,
      html: '<a href="x">',
    };
    expect(plop.renderString(template, data)).toBe(expected);
  });

  test("custom helpers receive arguments, hash and context", () => {
    plop.setHelper("join", function (list, options) {
      return this.prefix + list.join(options.hash.sep);
    });
    expect(
      plop.renderString("{{{join list sep='-'}}}", {
        prefix: ">",
        list: [1, 2],
      }),
    ).toBe(">1-2");
  });

  test("custom block helpers render their body and inverse", () => {
    plop.setHelper("ifEq", function (a, b, options) {
      return a === b ? options.fn(this) : options.inverse(this);
    });
    const template = "{{#ifEq kind 'x'}}{{name}}{{else}}other{{/ifEq}}";
    expect(plop.renderString(template, { kind: "x", name: "n" })).toBe("n");
    expect(plop.renderString(template, { kind: "y", name: "n" })).toBe("other");
  });

  test("partials render with context, parameters, blocks and dynamic names", () => {
    plop.setPartial("greet", "Hi {{name}}{{punctuation}}");
    plop.setPartial("wrap", "<{{> @partial-block}}>");
    const data = { name: "Ada", which: "greet", other: { name: "Bob" } };

    expect(plop.renderString("{{> greet}}", data)).toBe("Hi Ada");
    expect(plop.renderString("{{> greet other}}", data)).toBe("Hi Bob");
    expect(plop.renderString("{{> greet punctuation='!'}}", data)).toBe(
      "Hi Ada!",
    );
    expect(plop.renderString("{{> (lookup . 'which')}}", data)).toBe("Hi Ada");
    expect(plop.renderString("{{#> wrap}}{{name}}{{/wrap}}", data)).toBe(
      "<Ada>",
    );
  });

  test("a missing partial is an error", () => {
    expect(() => plop.renderString("{{> not-registered}}", {})).toThrow(
      /not-registered/,
    );
  });

  // GHSA: "JavaScript Injection via AST Type Confusion" (handlebars <= 4.7.8)
  test("does not execute code smuggled in through a template object", () => {
    const loc = { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } };
    const pathTo = (...parts) => ({
      type: "PathExpression",
      data: false,
      depth: 0,
      parts,
      original: parts.join(".") || "this",
      loc,
    });
    const template = {
      type: "Program",
      blockParams: [],
      strip: {},
      loc,
      body: [
        {
          type: "MustacheStatement",
          path: pathTo("lookup"),
          params: [
            pathTo(),
            {
              type: "NumberLiteral",
              value: "(globalThis.__plopInjected = true, 1)",
              original: 1,
              loc,
            },
          ],
          escaped: true,
          strip: { open: false, close: false },
          loc,
        },
      ],
    };

    try {
      expect(() => plop.renderString(template, { a: 1 })).toThrow();
      expect(globalThis.__plopInjected).toBeUndefined();
    } finally {
      delete globalThis.__plopInjected;
    }
  });

  // GHSA-8r5x-fm3f-whwj: handlebars 4.7.9 still accepted malformed templates
  test("rejects a template object with malformed block params", () => {
    const loc = { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } };
    const template = {
      type: "Program",
      blockParams: { length: 0 },
      strip: {},
      loc,
      body: [],
    };

    expect(() => plop.renderString(template, {})).toThrow(/blockParams/);
  });
});
