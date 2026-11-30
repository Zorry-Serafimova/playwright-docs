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
      { text: "Locators", link: "/locators/built-in" },
      { text: "Functions", link: "/functions/helpers" },
    ],

    sidebar: [
      {
        text: "Locators",
        items: [{ text: "Built-in Locators", link: "/locators/built-in" }],
      },
    ],
  },
});
