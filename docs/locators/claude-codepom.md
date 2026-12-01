# Playwright POM & Locator Rules (JavaScript)

> **Scope:** All Playwright test code: `pages/`, `components/`, `specs/`, `fixtures.js`.
> **Audience:** Human engineers and AI coding agents. Every rule is mandatory unless marked otherwise.

## 1. Core Principles

- Expose `Locator` instances. Never expose selector strings or `ElementHandle`.
- Keep element discovery in Page Objects and Component Objects. Keep assertions in spec files.
- Prefer user-facing locators (role, label, text) over implementation details (CSS classes, XPath, DOM position).
- Use ES Modules (`import`/`export`), `async/await`, `// @ts-check`, and JSDoc types in every file.

## 2. Project Layout

```
tests/
  pages/        # One class per page or route: LoginPage.js, UsersPage.js
  components/   # Reusable UI fragments: DataTable.js, InviteDialog.js, NavBar.js
  specs/        # *.spec.js: test flow + assertions only
  fixtures.js   # Extends `test` to inject Page Objects
```

## 3. Page Object Architecture

- Start every file with `// @ts-check`.
- Annotate the constructor parameter with `/** @param {import('@playwright/test').Page} page */`.
- Assign `this.page = page` as the first statement in the constructor.
- Define every static locator as a constructor property annotated with `/** @type {import('@playwright/test').Locator} */`.
- Define dynamic elements as methods that accept data (email, name, id) and return a `Locator`. Annotate them with `@returns {import('@playwright/test').Locator}`.
- Name action methods by user intent (`inviteUser`, `search`), not by mechanics (`clickButton2`).
- Keep locator methods synchronous. Never `await` inside a method whose job is to return a `Locator`.

```js
// @ts-check
import { DataTable } from "../components/DataTable.js";
import { InviteDialog } from "../components/InviteDialog.js";

export class UsersPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    /** @type {import('@playwright/test').Locator} */
    this.heading = page.getByRole("heading", { name: "Users", level: 1 });
    /** @type {import('@playwright/test').Locator} */
    this.searchInput = page.getByRole("searchbox", { name: "Search users" });
    /** @type {import('@playwright/test').Locator} */
    this.inviteButton = page.getByRole("button", { name: "Invite user" });

    /** @type {DataTable} */
    this.table = new DataTable(page.getByRole("table", { name: "Users" }));
    /** @type {InviteDialog} */
    this.inviteDialog = new InviteDialog(
      page.getByRole("dialog", { name: "Invite user" }),
    );
  }

  async goto() {
    await this.page.goto("/users");
  }

  /** @param {string} query */
  async search(query) {
    await this.searchInput.fill(query);
  }

  /** @param {string} email */
  async inviteUser(email) {
    await this.inviteButton.click();
    await this.inviteDialog.submit(email);
  }

  /**
   * @param {string} email
   * @returns {import('@playwright/test').Locator}
   */
  getRowByEmail(email) {
    return this.table.getRowByCellText(email);
  }
}
```

## 4. Spec Files

- Never call `page.locator()`, `page.getByRole()`, or any other `page.getBy*()` / `locator.getBy*()` method in `*.spec.js`.
- Access elements only through Page Object or Component Object properties and methods.
- Inject Page Objects through fixtures instead of calling `new` in every test.
- Assert with web-first assertions on returned locators: `await expect(locator).toBeVisible()`.

```js
// fixtures.js
// @ts-check
import { test as base } from "@playwright/test";
import { UsersPage } from "./pages/UsersPage.js";

export const test = base.extend({
  /** @param {{ page: import('@playwright/test').Page }} args */
  usersPage: async ({ page }, use) => {
    await use(new UsersPage(page));
  },
});

export { expect } from "@playwright/test";
```

```js
// specs/users.spec.js
// @ts-check
import { test, expect } from "../fixtures.js";

test("invited user appears in the users table", async ({ usersPage }) => {
  await usersPage.goto();
  await usersPage.inviteUser("ada@example.com");

  await expect(usersPage.getRowByEmail("ada@example.com")).toBeVisible();
  await expect(usersPage.inviteDialog.root).toBeHidden();
});
```

**Bad (in a spec):** `await page.getByRole('button', { name: 'Invite user' }).click();`
**Good:** `await usersPage.inviteButton.click();` or, better, `await usersPage.inviteUser(email);`

## 5. Locator Priority (Strict)

Choose the **highest-ranked** locator that uniquely identifies the element. Move down only when the higher rank cannot work.

| Rank | Locator                                   | Use for                                                        | Rule                                                                           |
| ---- | ----------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1    | `getByRole(role, { name })`               | Buttons, links, inputs, headings, dialogs, tables, rows, cells | Always pass `name`. Add `exact: true` when the name is a substring of another. |
| 2    | `getByLabel(text)`                        | Form fields with a `<label>` or `aria-label`                   | Use when role + name is ambiguous for a field.                                 |
| 3    | `getByPlaceholder(text)`                  | Inputs without an accessible label                             | Treat as a signal to request a proper label.                                   |
| 4    | `getByText(text)`                         | Non-interactive content: messages, toasts, paragraphs          | Never use for buttons or links; use `getByRole`.                               |
| 5    | `getByAltText(text)` / `getByTitle(text)` | Images, icons, elements with `title`                           | Prefer alt text for images.                                                    |
| 6    | `getByTestId(id)`                         | **Last resort only**                                           | Add a `// testid:` comment stating why ranks 1–5 fail.                         |

- Narrow broad matches with `.filter({ hasText })`, `.filter({ has })`, or `.filter({ hasNot })`.
- Combine conditions with `.and()` / `.or()` instead of falling back to CSS.
- Never use CSS selectors or XPath in `page.locator()`. If a third-party widget leaves no alternative, isolate it in one Component Object with a `// css-exception:` comment.

```js
// testid: canvas chart exposes no accessible role, label, or text
this.revenueChart = page.getByTestId("revenue-chart");
```

## 6. Component Objects & Scoping

- Accept a parent `Locator` (`rootLocator`) in every Component Object constructor. Never accept `Page`.
- Store it as `this.root` and derive **every** child locator from `this.root`, never from the global `page`.
- Let the owning Page Object decide where the component lives by passing the scoped root.
- Reuse one component class for every instance on the page (e.g., two tables, many cards) by passing different roots.

```js
// components/DataTable.js
// @ts-check
export class DataTable {
  /** @param {import('@playwright/test').Locator} rootLocator */
  constructor(rootLocator) {
    /** @type {import('@playwright/test').Locator} */
    this.root = rootLocator;
    /** @type {import('@playwright/test').Locator} */
    this.rows = this.root.getByRole("row");
    /** @type {import('@playwright/test').Locator} */
    this.nextPageButton = this.root.getByRole("button", { name: "Next page" });
  }

  /**
   * @param {string} text Exact text of any cell in the row.
   * @returns {import('@playwright/test').Locator}
   */
  getRowByCellText(text) {
    // Inner `has` locators resolve relative to each row, so build them from page(), not this.root.
    return this.rows.filter({
      has: this.root.page().getByRole("cell", { name: text, exact: true }),
    });
  }
}
```

```js
// components/InviteDialog.js
// @ts-check
export class InviteDialog {
  /** @param {import('@playwright/test').Locator} rootLocator */
  constructor(rootLocator) {
    /** @type {import('@playwright/test').Locator} */
    this.root = rootLocator;
    /** @type {import('@playwright/test').Locator} */
    this.emailInput = this.root.getByLabel("Email address");
    /** @type {import('@playwright/test').Locator} */
    this.sendButton = this.root.getByRole("button", { name: "Send invite" });
  }

  /** @param {string} email */
  async submit(email) {
    await this.emailInput.fill(email);
    await this.sendButton.click();
  }
}
```

**Bad:** `this.sendButton = page.getByRole('button', { name: 'Send invite' });` inside a component. It matches any "Send invite" button on the page and breaks when two dialogs exist.
**Good:** `this.sendButton = this.root.getByRole('button', { name: 'Send invite' });`

## 7. Forbidden Anti-Patterns

### 7.1 Exposing selector strings

```js
// BAD: strings leak selector knowledge and bypass Locator auto-waiting
export class LoginPage {
  constructor(page) {
    this.page = page;
    this.submitBtn = "#submit";
  }
  async submit() {
    await this.page.click(this.submitBtn);
  }
}
```

```js
// GOOD
export class LoginPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    /** @type {import('@playwright/test').Locator} */
    this.submitButton = page.getByRole("button", { name: "Sign in" });
  }
  async submit() {
    await this.submitButton.click();
  }
}
```

### 7.2 Assertions inside Page Object locator methods

```js
// BAD: hides the assertion, makes the method async, and blocks negative tests
async getRowByEmail(email) {
  const row = this.table.getRowByCellText(email);
  await expect(row).toBeVisible();
  return row;
}
```

```js
// GOOD: return the Locator; the spec decides what to assert
/** @param {string} email @returns {import('@playwright/test').Locator} */
getRowByEmail(email) {
  return this.table.getRowByCellText(email);
}
// spec: await expect(usersPage.getRowByEmail(email)).toBeHidden();
```

- Never import `expect` into `pages/` or `components/`.
- Rely on action auto-waiting. Use `await locator.waitFor()` only when an action needs explicit synchronization.

### 7.3 Brittle CSS, XPath, and unfiltered `.nth()`

```js
// BAD
this.saveButton = page.locator('.btn.btn-primary.mt-2');
this.firstName = page.locator('//form/div[2]/input');
getThirdRow() { return this.page.locator('tbody tr').nth(2); }
```

```js
// GOOD
this.saveButton = page.getByRole('button', { name: 'Save' });
this.firstName = page.getByLabel('First name');
/** @param {string} email */
getRowByEmail(email) { return this.table.rows.filter({ hasText: email }); }
```

- Use `.nth()`, `.first()`, or `.last()` only after `.filter()` has narrowed the set, and only when position is the behavior under test (e.g., sort order).

### 7.4 Other forbidden APIs

- `page.$()`, `page.$$()`, `ElementHandle`, and `page.waitForSelector()`: use Locators.
- String-selector actions (`page.click(sel)`, `page.fill(sel, v)`): call actions on Locators.
- `page.waitForTimeout()`: wait on a Locator state or web-first assertion.
- `{ force: true }` without a comment explaining the overlay or animation it bypasses.

## 8. Review Checklist (Run Before Every Commit)

- [ ] Every file starts with `// @ts-check`; every locator property has a `Locator` JSDoc type.
- [ ] No `page.locator()` / `getBy*()` calls in any `*.spec.js` file.
- [ ] No selector strings stored on Page or Component Objects.
- [ ] Every dynamic element is reached through a method returning a `Locator`.
- [ ] Every Component Object takes a `rootLocator` and scopes children to `this.root`.
- [ ] Each locator uses the highest feasible priority rank; every `getByTestId` has a `// testid:` reason.
- [ ] No `expect` imported in `pages/` or `components/`.
- [ ] No CSS classes, XPath, or `.nth()` without a preceding `.filter()`.
