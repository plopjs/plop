import { resolve, dirname } from "node:path";
import { renderPlop } from "./render.js";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

test("should show the description of the only generator before its prompts", async () => {
  const { findByText } = await renderPlop([], {
    cwd: resolve(__dirname, "./examples/prompt-only"),
  });
  expect(await findByText(/test - this is a test/)).toBeInTheConsole();
  expect(await findByText("What is your name?")).toBeInTheConsole();
});

test("should show the welcome message when the only generator is run", async () => {
  const { findByText } = await renderPlop([], {
    cwd: resolve(__dirname, "./examples/single-generator"),
  });
  expect(
    await findByText("Welcome to the single generator plopfile"),
  ).toBeInTheConsole();
  expect(await findByText(/component - create a component/)).toBeInTheConsole();
  expect(await findByText("What is the component name?")).toBeInTheConsole();
});
