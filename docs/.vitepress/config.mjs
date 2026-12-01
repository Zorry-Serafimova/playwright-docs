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
      { text: "Home", links: "/" },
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
      { text: "POM rules", link: "locators/claude-codepom" },
    ],

    sidebar: [
      {
        text: "Locators",
        items: [
          { text: "Built-in locators", link: "/locators/built-in" },
          {
            text: "Narrowing & Scoping",
            link: "/locators/narrowing-and-scoping",
          },
          { text: "POM rules", link: "/locators/claude-codepom" },
        ],
      },
    ],
  },
});
