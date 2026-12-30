export default function (plop) {
  plop.setWelcomeMessage("Welcome to the single generator plopfile");
  plop.setGenerator("component", {
    description: "create a component",
    prompts: [
      {
        type: "input",
        name: "name",
        message: "What is the component name?",
      },
    ],
  });
}
