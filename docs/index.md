---
layout: home

hero:
  name: "Playwright Cheatsheet JS"
  text: "Personal reference for Playwright"
  tagline: Locators, Page Objects, and the mistakes to avoid
  actions:
    - theme: brand
      text: Start with locators
      link: /locators/built-in
    - theme: alt
      text: POM rules
      link: /locators/claude-codepom
    - theme: alt
      text: Console cheatsheet
      link: /console/console-commands

features:
  - icon: 🎯
    title: Built-in locators
    details: getByRole, getByLabel, getByText and the rest, with example HTML and when to use each.
    link: /locators/built-in
    linkText: Pick a locator
  - icon: 🔍
    title: Narrowing & Scoping
    details: Chaining, filter(), and(), or(), and frameLocator() to target one element out of many.
    link: /locators/narrowing-and-scoping
    linkText: Narrow it down
  - icon: 🧱
    title: POM & Locator rules
    details: How to structure Page and Component Objects so tests stay readable and stable.
    link: /locators/claude-codepom
    linkText: Read the rules
  - icon: ⚠️
    title: Common mistakes
    details: Anti-patterns that make tests flaky or brittle, and what to write instead.
    link: /mistakes/mistakes_explained
    linkText: Avoid these
---

## Quick reference

| You're targeting…                  | Use                         |
| :--------------------------------- | :-------------------------- |
| Button, link, heading, dialog, row | `getByRole('…', { name })`  |
| Form field with a label            | `getByLabel()`              |
| A message or toast                 | `getByText()`               |
| One of many repeated items         | `getByRole()` + `.filter()` |
| Nothing else works                 | `getByTestId()`             |
