import { resolve, dirname } from "node:path";
import * as fs from "node:fs";
import { renderPlop } from "./render.js";
import { getFileHelper, waitForContent } from "./file-helper.js";
const { getFilePath } = getFileHelper();
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

test("Plop to add and rename files", async () => {
  const expectedFilePath = await getFilePath(
    "./examples/add-action/output/new-output.txt",
  );

  const { findByText, userEvent } = await renderPlop(["addAndNameFile"], {
    cwd: resolve(__dirname, "./examples/add-action"),
  });

  expect(await findByText("What should the file name be?")).toBeInTheConsole();

  await userEvent.keyboard("new-output");
  await userEvent.keyboard("[Enter]");

  await waitForContent(expectedFilePath, /Hello/);
});

test("Plop to add and change file contents", async () => {
  const expectedFilePath = await getFilePath(
    "./examples/add-action/output/new-output.txt",
  );

  const { findByText, userEvent } = await renderPlop(["addAndChangeFile"], {
    cwd: resolve(__dirname, "./examples/add-action"),
  });

  expect(await findByText("What's your name?")).toBeInTheConsole();

  await userEvent.keyboard("Corbin");
  await userEvent.keyboard("[Enter]");

  await waitForContent(expectedFilePath, /Hi Corbin!/);
});

test.todo("Test modify");
test("Plop to append literal text without duplicating it", async () => {
  const expectedFilePath = await getFilePath(
    "./examples/add-action/output/append-output.txt",
  );

  await renderPlop(["appendTwice", "id"], {
    cwd: resolve(__dirname, "./examples/add-action"),
  });

  await waitForContent(expectedFilePath, /last entry/);

  expect(fs.readFileSync(expectedFilePath, "utf8")).toBe(
    "-- ITEMS --\n$& [id].js\nlast entry",
  );
});

test.todo("Test built-in helpers");
test.todo("Test custom helpers");
