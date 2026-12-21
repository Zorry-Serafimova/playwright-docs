---
outline: [2, 3]
---

# Page Object Model (POM) & Locator Rules

A beginner-friendly guide to organizing Playwright tests in JavaScript.

::: tip How to use this page
Read **Parts 1 and 2** top to bottom the first time. They build one small example step by step. After that, use the outline on the right to jump to the rules, mistakes, or checklist.
:::

## Part 1: The basics

### What is a Page Object?

A **Page Object** is a JavaScript class that describes one page of your app:

- **What's on the page:** the buttons, inputs, and messages (as locators).
- **What a user can do there:** log in, search, invite someone (as methods).

Think of it like a TV remote. Your test presses "login" or "search" without needing to know how the page is wired inside.

### Why bother?

Without Page Objects, the same locator gets copied into many tests:

```js
// login.spec.js, checkout.spec.js, profile.spec.js... all repeat this
await page.getByRole("button", { name: "Sign in" }).click();
```

If the button text changes from "Sign in" to "Log in", you fix every test.

With a Page Object, the locator lives in **one place**. You fix one line, and every test keeps working.

### Key words

| Term | What it means |
| :--- | :--- |
| **Locator** | Playwright's way of describing how to find an element. It doesn't search the page until you use it (click, fill, expect). |
| **Page Object** | A class for one whole page, like `LoginPage` or `UsersPage`. |
| **Component Object** | A class for a piece of UI reused in many places, like a table, dialog, or nav bar. |
| **Spec file** | A test file, named `*.spec.js`. |
| **Fixture** | A Playwright feature that hands ready-made objects to your tests. |

### Folder layout

```
tests/
  pages/        # One class per page: LoginPage.js, UsersPage.js
  components/   # Reusable pieces: DataTable.js, InviteDialog.js
  specs/        # The tests: login.spec.js, users.spec.js
  fixtures.js   # Hands Page Objects to your tests
```

## Part 2: Build it step by step

### Step 1: Your first Page Object

Here's a Page Object for a simple login page:

```js
// pages/LoginPage.js
export class LoginPage {
  constructor(page) {
    this.page = page;

    this.usernameInput = page.getByLabel("Username");
    this.passwordInput = page.getByLabel("Password");
    this.signInButton = page.getByRole("button", { name: "Sign in" });
    this.errorMessage = page.getByRole("alert");
  }

  async goto() {
    await this.page.goto("/login");
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }
}
```

What each part does:

- **`constructor(page)`** runs once, when you create the object. Playwright's `page` is passed in.
- **`this.page = page`** saves the page so methods like `goto()` can use it later.
- **The locators** are defined once, as properties. Every test reuses them.
- **The methods** are named after what a user does (`login`), not how (`clickTheBlueButton`).

::: tip Locators are lazy
Defining a locator doesn't search the page. Playwright only looks for the element when you act on it. That's why it's safe to create them all in the constructor, before the page has even loaded.
:::

### Step 2: Use it in a test

```js
// specs/login.spec.js
import { test, expect } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage.js";

test("shows an error for a wrong password", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login("ada", "wrong-password");

  await expect(loginPage.errorMessage).toBeVisible();
});
```

Notice two things:

- The test has **no `getByRole` or `getByLabel` calls**. All of that lives in the Page Object.
- The test reads like plain steps: go to the page, log in, check for an error.

### Step 3: Turn on autocomplete

Plain JavaScript doesn't know what `page` is, so VS Code can't suggest methods like `.getByRole()` or warn about typos. Two small additions fix that:

1. Add `// @ts-check` as the first line of the file.
2. Add JSDoc comments that say what type each thing is.

```js
// @ts-check
/** @typedef {import("@playwright/test").Page} Page */
/** @typedef {import("@playwright/test").Locator} Locator */

export class LoginPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;

    /** @type {Locator} */
    this.usernameInput = page.getByLabel("Username");
    /** @type {Locator} */
    this.passwordInput = page.getByLabel("Password");
    /** @type {Locator} */
    this.signInButton = page.getByRole("button", { name: "Sign in" });
    /** @type {Locator} */
    this.errorMessage = page.getByRole("alert");
  }

  async goto() {
    await this.page.goto("/login");
  }

  /**
   * @param {string} username
   * @param {string} password
   */
  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }
}
```

The two `@typedef` lines at the top are shortcuts. They let you write `Page` and `Locator` instead of the long `import("@playwright/test").Locator` every time.

::: info
These are only comments. They don't change how the code runs. They just let VS Code check your work as you type. From here on, every example uses them.
:::

### Step 4: Elements that change (dynamic elements)

Some elements depend on data. A users table has one row per user, so you can't write a property for every row.

Instead, write a **method that takes the data and returns a locator**:

```js
// pages/UsersPage.js
// @ts-check
/** @typedef {import("@playwright/test").Page} Page */
/** @typedef {import("@playwright/test").Locator} Locator */

export class UsersPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;

    /** @type {Locator} */
    this.rows = page.getByRole("row");
  }

  /**
   * @param {string} email
   * @returns {Locator}
   */
  getRowByEmail(email) {
    return this.rows.filter({ hasText: email });
  }
}
```

Using it in a test:

```js
await expect(usersPage.getRowByEmail("ada@example.com")).toBeVisible();
```

::: warning Keep these methods simple
A method that returns a locator should **not** be `async` and should **not** use `await`. It just builds the locator and hands it back. The test decides what to do with it.
:::

### Step 5: Reusable pieces (Component Objects)

Some UI appears in many places: a dialog, a table, a nav bar. Instead of repeating its locators in every Page Object, give it its own class: a **Component Object**.

The key difference: a component receives a **root locator** (the box it lives in) instead of the whole `page`, and only searches **inside that box**.

```js
// components/InviteDialog.js
// @ts-check
/** @typedef {import("@playwright/test").Locator} Locator */

export class InviteDialog {
  /** @param {Locator} rootLocator */
  constructor(rootLocator) {
    /** @type {Locator} */
    this.root = rootLocator;

    /** @type {Locator} */
    this.emailInput = this.root.getByLabel("Email address");
    /** @type {Locator} */
    this.sendButton = this.root.getByRole("button", { name: "Send invite" });
  }

  /** @param {string} email */
  async submit(email) {
    await this.emailInput.fill(email);
    await this.sendButton.click();
  }
}
```

The Page Object decides where the component lives and passes in the root:

```js
// inside UsersPage's constructor
/** @type {Locator} */
this.inviteButton = page.getByRole("button", { name: "Invite user" });

this.inviteDialog = new InviteDialog(
  page.getByRole("dialog", { name: "Invite user" }),
);
```

And adds a method that uses it:

```js
/** @param {string} email */
async inviteUser(email) {
  await this.inviteButton.click();
  await this.inviteDialog.submit(email);
}
```

::: tip Why `this.root` and not `page`?
`page.getByRole("button", { name: "Send invite" })` searches the **whole page**. If two dialogs are open, it finds two buttons and fails.
`this.root.getByRole(...)` searches **only inside this dialog**, so it always finds the right one.
:::

### Step 6: Skip the `new` with fixtures

Writing `new LoginPage(page)` in every test gets repetitive. A **fixture** does it once for all tests.

Create `fixtures.js`:

```js
// fixtures.js
// @ts-check
import { test as base } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage.js";
import { UsersPage } from "./pages/UsersPage.js";

export const test = base.extend({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  usersPage: async ({ page }, use) => {
    await use(new UsersPage(page));
  },
});

export { expect } from "@playwright/test";
```

Now tests import from `fixtures.js` and ask for the Page Object by name:

```js
// specs/users.spec.js
// @ts-check
import { test, expect } from "../fixtures.js";

test("invited user appears in the table", async ({ usersPage }) => {
  await usersPage.page.goto("/users");
  await usersPage.inviteUser("ada@example.com");

  await expect(usersPage.getRowByEmail("ada@example.com")).toBeVisible();
});
```

::: info
Import `test` and `expect` from **your** `fixtures.js`, not from `@playwright/test`. Otherwise the `usersPage` fixture won't exist.
:::

## Part 3: Choosing locators

### Ask: "How would a user find this?"

Users find things by what they **see**: a button that says "Save", a field labelled "Email". Your locators should do the same. They're more stable than CSS classes, and they also check that the page is accessible.

### The priority order

Use the **first** one on this list that works:

| # | Locator | Best for |
| :--- | :--- | :--- |
| 1 | `getByRole()` with `name` | Buttons, links, headings, inputs, dialogs, tables |
| 2 | `getByLabel()` | Form fields with a label |
| 3 | `getByPlaceholder()` | Inputs with no label, only placeholder text |
| 4 | `getByText()` | Messages, toasts, paragraphs (not buttons or links) |
| 5 | `getByAltText()` / `getByTitle()` | Images, icons with a tooltip |
| 6 | `getByTestId()` | **Last resort only** |

For examples of each, see [Built-in locators](../locators/built-in.md).

### Always give `getByRole` a name

```js
page.getByRole("button");                    // ❌ matches every button
page.getByRole("button", { name: "Save" });  // ✅ matches one
```

If "Save" also matches "Save draft", add `exact: true`:

```js
page.getByRole("button", { name: "Save", exact: true });
```

### When you have to use `getByTestId`

Some elements have nothing a user can read, like a chart drawn on a `<canvas>`. Then `getByTestId` is fine, but leave a comment explaining why:

```js
// testid: chart is drawn on a canvas, so it has no role, label, or text
this.revenueChart = page.getByTestId("revenue-chart");
```

### Narrowing down a match

When a locator finds many elements, narrow it instead of falling back to CSS:

```js
// Inside a section
page.getByRole("region", { name: "Billing" }).getByRole("button", { name: "Edit" });

// One row out of many
page.getByRole("row").filter({ hasText: "ada@example.com" });
```

More on this in [Narrowing & Scoping](../locators/narrowing-and-scoping.md).

## Part 4: The rules

Short versions of everything above. Each one is a single habit.

### Page Objects

1. Start every file with `// @ts-check`.
2. Save the page with `this.page = page` first thing in the constructor.
3. Define fixed elements as locator properties in the constructor.
4. For elements that depend on data, write a method that returns a locator.
5. Name action methods after what the user does: `login`, `search`, `inviteUser`.

### Tests

1. Never find elements in a test file. No `page.getByRole()`, `page.locator()`, or similar.
2. Use the locators and methods from your Page Objects.
3. Put every `expect` in the test, never in a Page Object.

### Component Objects

1. Take a `rootLocator` in the constructor, never `page`.
2. Find every child element from `this.root`.

## Part 5: Common mistakes

Each mistake shows the wrong way, the right way, and why it matters. Click the tabs to switch.

### Mistake 1: Storing selector strings

::: code-group

```js [❌ Wrong]
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.submitBtn = "#submit"; // just a string
  }

  async submit() {
    await this.page.click(this.submitBtn);
  }
}
```

```js [✅ Right]
export class LoginPage {
  /** @param {Page} page */
  constructor(page) {
    this.page = page;
    /** @type {Locator} */
    this.submitButton = page.getByRole("button", { name: "Sign in" });
  }

  async submit() {
    await this.submitButton.click();
  }
}
```

:::

**Why:** a string is just text. A locator is a Playwright object that waits for the element, retries, and works with `expect`. Strings also tempt people to use CSS IDs, which break when developers rename them.

### Mistake 2: Putting `expect` in a Page Object

::: code-group

```js [❌ Wrong]
async getRowByEmail(email) {
  const row = this.rows.filter({ hasText: email });
  await expect(row).toBeVisible(); // checks inside the Page Object
  return row;
}
```

```js [✅ Right]
/**
 * @param {string} email
 * @returns {Locator}
 */
getRowByEmail(email) {
  return this.rows.filter({ hasText: email });
}

// In the test:
await expect(usersPage.getRowByEmail(email)).toBeVisible();
```

:::

**Why:** the wrong version can't be used to test that a row is **gone**, because it always demands the row be visible. Keep Page Objects for finding things and tests for checking them.

::: tip
If a Page Object file imports `expect`, that's a sign something is in the wrong place.
:::

### Mistake 3: Using CSS classes or XPath

::: code-group

```js [❌ Wrong]
this.saveButton = page.locator(".btn.btn-primary.mt-2");
this.firstName = page.locator("//form/div[2]/input");
```

```js [✅ Right]
this.saveButton = page.getByRole("button", { name: "Save" });
this.firstName = page.getByLabel("First name");
```

:::

**Why:** CSS classes change whenever someone restyles the page, and XPath breaks whenever the layout shifts. The button's text and the field's label almost never change.

### Mistake 4: Picking by position with `nth()`

::: code-group

```js [❌ Wrong]
getThirdRow() {
  return this.page.getByRole("row").nth(2);
}
```

```js [✅ Right]
/** @param {string} email */
getRowByEmail(email) {
  return this.rows.filter({ hasText: email });
}
```

:::

**Why:** "the third row" changes when data is added, deleted, or sorted. "The row for ada@example.com" doesn't.

::: info When `nth()` is OK
Use `.first()`, `.last()`, or `.nth()` only **after** `.filter()`, and only when the order is the thing you're testing, like checking a sorted list.
:::

### Mistake 5: Using `page` inside a component

::: code-group

```js [❌ Wrong]
constructor(rootLocator) {
  this.root = rootLocator;
  this.sendButton = page.getByRole("button", { name: "Send invite" });
}
```

```js [✅ Right]
constructor(rootLocator) {
  this.root = rootLocator;
  this.sendButton = this.root.getByRole("button", { name: "Send invite" });
}
```

:::

**Why:** `page` searches the whole screen, so the component might grab a button from somewhere else. `this.root` keeps the search inside the component.

### Mistake 6: Finding elements in the test

::: code-group

```js [❌ Wrong]
test("invite a user", async ({ page }) => {
  await page.getByRole("button", { name: "Invite user" }).click();
  await page.getByLabel("Email address").fill("ada@example.com");
});
```

```js [✅ Right]
test("invite a user", async ({ usersPage }) => {
  await usersPage.inviteUser("ada@example.com");
});
```

:::

**Why:** locators in tests get copied around, and then one UI change breaks many tests. Keep them in Page Objects so each one is defined once.

### Mistake 7: Using old or unreliable APIs

| Don't use | Use instead |
| :--- | :--- |
| `page.$()`, `page.$$()` | Locators: `page.getByRole(...)` |
| `page.click("#id")`, `page.fill("#id", "x")` | Actions on locators: `locator.click()`, `locator.fill("x")` |
| `page.waitForTimeout(3000)` | `await expect(locator).toBeVisible()` |
| `{ force: true }` with no comment | Fix what's covering the element, or explain it in a comment |

**Why:** fixed waits make tests slow and still flaky. Locators and `expect` wait automatically, only as long as needed.

For mistakes from real projects, see [Common Mistakes](../mistakes/playwright-cheatsheet.md).

## Checklist

Run through this before you commit:

- [ ] Every file starts with `// @ts-check`.
- [ ] No test file calls `page.getByRole()`, `page.locator()`, or similar.
- [ ] Page Objects store locators, not selector strings.
- [ ] Elements that depend on data have a method that returns a locator.
- [ ] Component Objects take a `rootLocator` and search from `this.root`.
- [ ] Each locator is as high on the priority list as possible.
- [ ] Every `getByTestId` has a comment explaining why.
- [ ] No Page Object or component imports `expect`.
- [ ] No CSS classes, XPath, or `nth()` without `filter()` first.
