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
        text: "Playwright Basics",
        items: [
          { text: "Built-in locators", link: "/basics/built-in" },
          {
            text: "Narrowing/Scoping",
            link: "/basics/narrowing-and-scoping",
          },
          {
            text: "Assertions and Actions",
            link: "/basics/assertions-and-actions",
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
      "/basics/": [
        {
          text: "Playwright Basics",
          items: [
            { text: "Built-in locators", link: "/basics/built-in" },
            {
              text: "Narrowing & Scoping",
              link: "/basics/narrowing-and-scoping",
            },
            {
              text: "Assertions & Actions",
              link: "/basics/assertions-and-actions",
            },
          ],
        },
      ],
    },

    outline: [2, 3],
  },
});
