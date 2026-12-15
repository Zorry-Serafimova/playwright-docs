# Playwright POM, Level 2: Lessons from the Toolshop Project

What changed when moving from Sauce Demo to a bigger, shared, real-world-style practice site ([practicesoftwaretesting.com](https://practicesoftwaretesting.com)). Each module has the **key idea**, an **example** and **watch-outs**.

| #   | Module                                                                        | You'll learn                                                           |
| --- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | [Project setup](#module-1--project-setup)                                     | `jsconfig.json`, imports that work in VS Code **and** at run time      |
| 2   | [Test data you create](#module-2--test-data-you-create)                       | account objects, `newUser()` with overrides, unique emails             |
| 3   | [Testing on a shared public site](#module-3--testing-on-a-shared-public-site) | account locks, hourly resets, what to test with which user             |
| 4   | [Debugging toolkit](#module-4--debugging-toolkit)                             | step-through, slow motion, snapshots, the Network tab                  |
| 5   | [Forms that react](#module-5--forms-that-react)                               | validation on blur, lookups that overwrite fields, waiting for them    |
| 6   | [Advanced locators](#module-6--advanced-locators)                             | regex test ids, generated IDs, `.and()`, `aria-label`, parent elements |
| 7   | [Components](#module-7--components)                                           | NavBar, Pagination, Filters, ProductGrid, ProductCard                  |
| 8   | [Data-driven tests](#module-8--data-driven-tests)                             | one test per item, data that describes its own meaning                 |
| 9   | [Assertions that last](#module-9--assertions-that-last)                       | avoiding brittle checks, choosing the right matcher                    |
| 10  | [JSDoc reference](#module-10--jsdoc-reference)                                | parameters, optional values, object shapes, typedefs                   |

---

## Module 1 — Project setup

**Key idea:** VS Code only treats your folders as one project when there's a `jsconfig.json` in the root. Without it: no autocomplete across files, no auto-import, and classes "can't be found".

```json
// jsconfig.json  (project root, next to package.json)
{
  "compilerOptions": { "checkJs": true, "noImplicitAny": false },
  "include": [
    "tests/**/*.js",
    "pages/**/*.js",
    "data/**/*.js",
    "fixtures/**/*.js"
  ]
}
```

After creating or changing it: **Ctrl+Shift+P → Developer: Reload Window**.

**Every file imports what it uses**, with the `.js` ending:

```js
import { BasePage } from "./BasePage.js"; // same folder
import { newUser } from "../data/users.js"; // one folder up
```

Make auto-import add the `.js` for you (settings.json):

```json
"javascript.preferences.importModuleSpecifierEnding": "js"
```

**Watch out**

- `';' expected` inside the config: the file is named `.js`, or it contains two `{ }` objects. It must be exactly `jsconfig.json`, one object.
- An import without `.js` can look fine in the editor but fail at run time with `Cannot find module`.
- Methods must sit **inside** the class braces; outside them you get "unexpected keyword".
- `{ … }` in examples is a placeholder. A literal `…` in your code is an error.

---

## Module 2 — Test data you create

**Key idea:** when accounts don't share one password, store each account as an **object**. When tests need users that don't exist yet, **create them** with a function that returns a new, unique user every time.

```js
// data/users.js
export const USERS = {
  customer2: {
    email: "customer@example.com",
    password: "welcome",
    name: "John Doe",
  },
};

/**
 * @param {Partial<User>} [overrides]
 * @returns {User}
 */
export function newUser(overrides = {}) {
  const rand = Math.floor(Math.random() * 1000);
  const id = `${Date.now()}${rand}`; // unique, even with tests in parallel
  return {
    firstName: "Joe",
    lastName: "Tester",
    email: `Joe+${id}@example.com`, // example.com = reserved, never a real person
    password: "Str0ng!Pass2026",
    // …every required field of the form
    ...overrides, // replaces whatever you pass in
  };
}
```

```js
newUser(); // all fields valid
newUser({ password: "Ab1!" }); // only the password is wrong
newUser({ firstName: "" }); // a required field missing
```

**Store it, or call it inline?**

| The test later needs the user's details (email, password, name…) | `const user = newUser();` then `register(user)` |
| ---------------------------------------------------------------- | ----------------------------------------------- |
| Only the page's reaction is checked                              | `register(newUser({ … }))`                      |

**Watch out**

- Calling `newUser()` twice creates two **different** users. Register and sign in with the **same** object.
- A typo in test data doesn't throw an error; the site just rejects it (a 401). Check the request payload (Module 4).
- Take expected values from the data: `toContainText(\`${user.firstName} ${user.lastName}\`)`, not a typed name.

---

## Module 3 — Testing on a shared public site

**Key idea:** everyone practises on the same site at the same time, so your tests must not depend on, or damage, shared state.

| Fact about the site                                             | What it means for your tests                                                                             |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 3 wrong passwords **lock** an account                           | Never fail a login on a shared account. Register a fresh user and fail with **that** one.                |
| Others change shared accounts' favorites, invoices and profiles | Tests that check **what's stored** use your own new user.                                                |
| The database **resets every hour**                              | Register users **during the run**, never by hand ahead of time. Locked demo accounts come back unlocked. |
| Demo accounts reappear after every reset                        | They're reliable for "just sign in" tests.                                                               |
| A test running **across** the reset loses its data              | One random failure on the hour → one retry on CI covers it.                                              |
| Bot protection can appear                                       | Use few workers; don't loop the suite endlessly.                                                         |

**Rule of thumb:** use shared accounts for **doing** things. Use your own new user for **failing on purpose** and **checking what's stored**. **Each test creates what it checks:** place the order, _then_ look for its invoice.

**Order of work:** build the data helpers (`newUser()`, registration) **before** the tests that need them.

---

## Module 4 — Debugging toolkit

**Key idea:** "the click did nothing" usually means the click worked and **the site said no**. Find out what the site saw.

**Step through a test, one line at a time**

```bash
npx playwright test -g "AU-05" --headed --debug
```

Or pause at an exact point (remove it afterwards):

```js
await this.postalCode.fill(user.postalCode);
await this.page.pause(); // inspect the page, then click Resume
```

**Slow everything down** (temporarily, in `playwright.config.js`):

```js
use: {
  launchOptions: {
    slowMo: 800;
  }
} // 0.8 s between actions; run with --headed
```

**Replay with snapshots and network:** `npx playwright test -g "AU-05" --ui`, then click a step → **Before / After** snapshots and the **Network** tab.

| In the Network tab you see | It means                                                                |
| -------------------------- | ----------------------------------------------------------------------- |
| no request at all          | the click came too early; wait for the form to be ready                 |
| **401**                    | wrong credentials, often a **typo in your data** (read the **payload**) |
| 403, or an HTML page       | bot protection blocked it                                               |
| 423 / 429                  | locked, or too many attempts                                            |
| 200 but no redirect        | it worked; check your URL assertion                                     |

**Real example:** the payload showed `customer@practicesoft`**`a`**`retesting.com`. A missing `w` caused every "login failure".

**Watch out:** don't keep `console.log` for messages your assertions already check. A failing `toHaveText` prints **Expected** and **Received** for you, and logs on every passing run just add noise.

---

## Module 5 — Forms that react

**Key idea:** some fields change when you **leave** them, or change **other** fields. Find out _what triggers what_, then fill and wait in that order.

**Validation on blur.** The message updates when focus leaves the field, so one shown mid-typing may be stale:

```js
await registerPage.password.fill("Ab1!");
await registerPage.password.blur(); // or .press("Tab")
await expect(registerPage.passwordError).toBeVisible();
```

(A submit click blurs the last field for you.)

**A lookup that fills other fields.** On Toolshop's registration form, an address lookup fills street, city and state, but only once **name, date of birth, country, postal code and house number** are all filled. Typing the house number is the trigger.

```js
/** Fills only what the address lookup needs. Doesn't submit. */
async fillForAddressLookup(user) {
  if (user.firstName) await this.firstName.fill(user.firstName);
  if (user.lastName) await this.lastName.fill(user.lastName);
  if (user.dateOfBirth) await this.dateOfBirth.fill(user.dateOfBirth);
  if (user.country) await this.country.selectOption({ label: user.country });
  if (user.postalCode) await this.postalCode.fill(user.postalCode);
  if (user.houseNumber) await this.houseNumber.fill(user.houseNumber);   // last: triggers it
}

async register(user) {
  await this.fillForAddressLookup(user);

  const lookupReady = user.firstName && user.lastName && user.dateOfBirth
                   && user.country && user.postalCode && user.houseNumber;
  if (lookupReady) await expect(this.street).not.toBeEmpty();   // wait for the lookup

  if (user.street) await this.street.fill(user.street);         // now overwrite safely
  // …remaining fields, then submit
}
```

An even more precise wait: listen for the lookup's **response** (the same "listen before acting" pattern as new tabs):

```js
const lookup = this.page.waitForResponse((res) =>
  res.url().includes("postcode"),
);
await this.houseNumber.fill(user.houseNumber);
await lookup;
```

**Watch out**

- **Fill in page order**, like a person would. Choices higher up (like country) can reset fields below them.
- Only wait for the lookup when it will happen (`lookupReady`). Tests that leave a trigger field empty would otherwise time out.
- **Generated values** (fake addresses) → check `not.toBeEmpty()`, never the exact text.
- A test that passes _without_ the wait can still be flaky: if the lookup lands late, it overwrites your values.
- Find the trigger by watching the **Network** tab while you fill the form.

---

## Module 6 — Advanced locators

**Regex test ids, anchored.** `getByTestId` accepts a regex. Anchor it with `^` and `$`, so it can't match neighbours that start the same way:

```js
this.cards = this.grid.getByTestId(/^product-\d+$/); // product-1, product-27 …
// /^product-/ would ALSO match "product-price" inside every card
```

Write a regex **without quotes**: `getByTestId("/^product-\d+$/")` searches for that literal text.

**Generated IDs (ULIDs).** `category-01M9GW3J2S0M63XZE6K7Y2VXQF` is a 26-character generated ID. Never put one in a test, because it's meaningless and may change after a data reset. Use it only to find **all** items of a kind, and pick **one** by its visible name:

```js
const ULID = "[0-9A-Z]{26}";
this.brands = page.getByTestId(new RegExp(`^brand-${ULID}$`));   // new RegExp: build a regex from a template

brand(name) {
  return this.brands.and(this.page.getByRole("checkbox", { name, exact: true }));
}
```

`a.and(b)` matches elements that satisfy **both** locators: "a brand checkbox **and** named X".

**`aria-label` becomes the accessible name.**

```html
<button aria-label="Page-2">2</button>
```

```js
this.root.getByRole("button", { name: "Page-2", exact: true }); // exact: "Page-1" ≠ "Page-10"
```

`hasText("2")` would also match 12, 20, 21…

**When the state is on the parent.**

```html
<li class="page-item disabled">
  <button data-test="pagination-prev">«</button>
</li>
```

```js
await expect(pagination.previous).toBeDisabled(); // ❌ the button has no disabled attribute
await expect(pagination.previous.locator("..")).toHaveClass(/disabled/); // ✅ ".." = parent element
```

(Worth noting as a possible accessibility bug: only the styling says it's unavailable.)

**Containers to scope a search:** `data-test="grid"` = the product area. Search **inside** it: `this.grid.getByTestId(...)`.

**Watch out**

- Never use `_ngcontent-ng-c2621549667`-style attributes. They're generated by Angular and change between builds.
- Option values can carry meaning: `value="price,desc"` → `const [by, direction] = option.value.split(",")`.

---

## Module 7 — Components

**Key idea:** pages are made of **pieces** that repeat. Give each piece its own class, and let pages **hold** them ("has a"), alongside inheriting what every page shares ("is a").

```
BasePage                     is-a: page, title, nav (a NavBar)
  ├── LoginPage / RegisterPage   one class per page (separate URLs)
  ├── CheckoutPage               one URL with 4 steps → one class with stages
  └── HomePage                   has-a: ProductGrid, Filters, Pagination
                                         ProductGrid → card(name) → ProductCard
```

**A component built from `page`** (the grid, the filters, pagination):

```js
export class ProductGrid {
  constructor(page) {
    this.page = page;
    this.grid = page.getByTestId("grid");
    this.cards = this.grid.getByTestId(/^product-\d+$/);
    this.itemNames = this.grid.getByTestId("card-title");
    this.itemPrices = this.grid.getByTestId("product-price");
  }
  item(name) {
    return this.cards.filter({ hasText: name });
  }
  card(name) {
    return new ProductCard(this.item(name));
  }
  async getNames() {
    return (await this.itemNames.allTextContents()).map((n) => n.trim());
  }
  async getPrices() {
    return (await this.itemPrices.allTextContents()).map((t) =>
      Number(t.replace(/[^0-9.]/g, "")),
    );
  }
}
```

**A component built from a _locator_** (one card): everything inside is relative to that card.

```js
export class ProductCard {
  /** @param {import('@playwright/test').Locator} root */
  constructor(root) {
    this.root = root;
    this.name = root.getByTestId("card-title");
    this.price = root.getByTestId("product-price");
  }
  async open() {
    await this.root.click();
  }
}

const hammer = homePage.products.card("Hammer");
await expect(hammer.price).toHaveText("$12.58");
```

**The page as a container:**

```js
export class HomePage extends BasePage {
  constructor(page) {
    super(page);
    this.products = new ProductGrid(page);
    this.filters = new Filters(page);
    this.pagination = new Pagination(page);
  }
}
```

| Grid (list)                                | Card (one item)                                           |
| ------------------------------------------ | --------------------------------------------------------- |
| counts, search results, sort order, paging | one product's parts: name, price, badge, favorite button… |
| `products.priceOf("Hammer")`               | `products.card("Hammer").price`                           |

**Deciding what's a page:**

- **Different URL → separate class**: sign in and register.
- **One URL that changes in place → one class with stages**: the 4-step checkout.
- `getByRole("…")` locators that **return** something need no `async`. Methods that **do** something do.

**Watch out:** naming a class `ProductCard` when it holds **all** the cards confuses readers. Name classes for what they represent.

---

## Module 8 — Data-driven tests

**Key idea:** put the _variations_ in a list, and let a loop create one test per item. Store enough in each item for one test body to handle all of them.

```js
const WEAK_PASSWORDS = [
  { password: "Ab1!", reason: "too short", errorMsg: REGISTER_ERRORS.shortPwd },
  {
    password: "password1!",
    reason: "no uppercase letter",
    errorMsg: REGISTER_ERRORS.pwdRules,
  },
  {
    password: "Password!!",
    reason: "no number",
    errorMsg: REGISTER_ERRORS.pwdRules,
  },
];

for (const weak of WEAK_PASSWORDS) {
  test(`AU-06b Rejects password with ${weak.reason}`, async ({ page }) => {
    await registerPage.register(newUser({ password: weak.password }));
    await expect(registerPage.passwordError).toHaveText(weak.errorMsg);
    await expect(page).toHaveURL(registerPage.url);
  });
}
```

Each item breaks **one rule only**, so a failure points at exactly that rule.

```js
// data/sortOptions.js: the value already says what the sort means
export const SORT_OPTIONS = [
  { value: "name,asc", label: "Name (A - Z)" },
  { value: "price,desc", label: "Price (High - Low)" },
];

const [by, direction] = option.value.split(","); // "price,desc" → ["price", "desc"]
```

**Where data lives:** used by **one** spec → a constant in that spec. Used by **two or more** → `data/`. Name data files consistently (`users.js`, `messages.js`, `sortOptions.js`).

**Watch out:** give constants names that describe their **meaning**. If three rules show the same message, call it `pwdRules`, not `invalidCharacters`.

---

## Module 9 — Assertions that last

| Instead of…                                     | Use                           | Why                                                        |
| ----------------------------------------------- | ----------------------------- | ---------------------------------------------------------- |
| `toHaveTitle("Overview - … - Toolshop - v5.0")` | `toHaveTitle(/Overview/)`     | the version changes with every release                     |
| `toHaveText("Jane Doe")` on a menu button       | `toContainText(account.name)` | menus hold icons and spacing; the name comes from the data |
| `not.toHaveValue("")`                           | `not.toBeEmpty()`             | reads like the requirement; both retry                     |
| `toBeVisible()` then `toHaveText(x)`            | just `toHaveText(x)`          | `toHaveText` already waits for the element                 |
| URL checks in tests that never submit           | nothing                       | staying on the page proves nothing                         |
| `/product/`                                     | `/\/product\/\w+/`            | specific enough to only match the detail page              |

**Need "at least one real character"?** `toHaveValue(/\w/)`.

---

## Module 10 — JSDoc reference

Type `/**` + **Enter** above a function, and VS Code writes the skeleton.

```js
/**
 * Fills the form and clicks Login. Pass "" to leave a field empty.
 * @param {string} email
 * @param {string} password
 * @param {number} [quantity]        // [ ] = optional
 */

/** @param {...string} names */ // any number of arguments
/** @param {import('@playwright/test').Page} page */
/** @param {import('@playwright/test').Locator} root */

/**
 * @typedef {Object} User
 * @property {string} email
 * @property {string} password
 */
/** @typedef {import('../data/users.js').User} User */ // reuse it in another file
/** @param {Partial<User>} [overrides] */ // any fields, none required
```

One `/** */` block per function, sitting **directly** above it, with one `@param` line per parameter, names matching exactly.
