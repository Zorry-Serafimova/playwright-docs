import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Playwright JS Notes",
  description: "Locators, functions, and automation patterns",

  // REQUIRED for GitHub Pages project sites (must match your repo name)
  base: "/playwright-docs/",

  themeConfig: {
    // Enables built-in local search bar
    search: {
      provider: "local",
    },

    nav: [
      { text: "Home", link: "/" },
      {
        text: "Locators",
        items: [
          { text: "Built-in locators", link: "/locators/built-in" },
          {
            text: "Narrowing/Scoping",
            link: "/locators/narrowing-and-scoping",
          },
        ],
      },
      { text: "POM rules", link: "/pom/claude-codepom" },
      { text: "Common Mistakes", link: "/mistakes/playwright-cheatsheet" },
      {
        text: "Project notes",
        link: "/toolshop_learning/toolshop-learning-modules",
      },
      { text: "Console commands", link: "/console/console-commands" },
    ],

    sidebar: {
      "/locators/": [
        {
          text: "Locators",
          items: [
            { text: "Built-in locators", link: "/locators/built-in" },
            {
              text: "Narrowing & Scoping",
              link: "/locators/narrowing-and-scoping",
            },
          ],
        },
      ],
    },

    outline: [2, 3],
  },
});
