# Common Mistakes: JavaScript & Playwright

Every mistake below happened while building the Sauce Demo and Toolshop test suites. Each entry shows **what you see**, the **wrong** and **right** code, and **why**.

**Quick diagnosis by error message**

| You see | Most likely cause | Section |
|---|---|---|
| `Timeout … waiting for locator` | the locator matches **nothing**: typo, wrong page, element hidden | [P3](#p3-a-timeout-means-nothing-matched) |
| `strict mode violation … resolved to 2 elements` | the locator matches **too much** | [P4](#p4-strict-mode-the-locator-matches-too-much) |
| `… is not a function` | missing `()`, a locator used as a method, a misspelled method, or `async` returning a Promise | [J3](#j3-methods-need--getters-dont), [J9](#j9-a-property-and-a-method-with-the-same-name), [J10](#j10-async-on-a-method-that-only-returns-a-locator) |
| `Cannot read properties of undefined` | something wasn't set yet: `page`, a `.find()` result, an unpassed argument | [J12](#j12-find-can-return-undefined), [P13](#p13-save-page-before-creating-locators-from-it) |
| `ReferenceError: x is not defined` | missing `this.`, or a variable outside its scope | [J1](#j1-thisproperty-vs-a-plain-variable) |
| `Cannot find module` | wrong import path or capitals | [S1](#s1-import-paths--vs-) |
| `SyntaxError` and the whole file fails | a missing bracket or brace | [J15](#j15-a-missing-bracket-breaks-the-whole-file) |
| Test passes but checks nothing | missing `await`, `toBeTruthy()` on a locator, `toHaveCount(1)` instead of the text | [P1](#p1-missing-await), [P7](#p7-tobetruthy-doesnt-check-the-page), [P6](#p6-tohavecount-vs-tohavetext) |
| `Navigation … is interrupted by another navigation` | `goto` overlapping a click or a redirect | [F1](#f1-a-navigation-interrupted-by-a-redirect) |
| Passes sometimes, fails sometimes | a lost click, or acting before the page has loaded | [F2](#f2-a-lost-click-the-page-wasnt-listening-yet), [F3](#f3-checking-the-url-isnt-the-same-as-the-page-has-loaded) |
| `Expected has value: undefined` / `expected value must be a string` | a renamed key; the test still uses the old name | [J16](#j16-a-renamed-key-leaves-undefined-behind) |
| A field the site fills itself stays empty and the wait times out | a dropdown label that doesn't match, a wait without a guard, or a field the site doesn't always fill | [P19](#p19-copy-dropdown-labels-from-the-page), [P20](#p20-only-wait-for-what-you-know-will-happen), [P21](#p21-forms-that-fill-themselves) |
| `Argument of type … is not assignable to parameter` | the JSDoc type requires fields you're leaving out on purpose | [S7](#s7-optional-fields-partial-and-typedef) |

---

## JavaScript

### J1. `this.property` vs. a plain variable

Inside a class, the object's own data always needs `this.`. Parameters and `let`/`const` variables don't.

```js
withdrawalsThisMonth++;            // ❌ ReferenceError: looks for a local variable
this.withdrawalsThisMonth++;       // ✅

if (this.balance - this.amount …)  // ❌ `amount` is a parameter, not a property → undefined → NaN
if (this.balance - amount …)       // ✅
```

**Rule:** set in the constructor (`this.x = …`) → use `this.x`. A parameter or local variable → use its plain name.

### J2. `let` in a constructor creates nothing on the object

```js
constructor() {
  let withdrawalsThisMonth = 0;    // ❌ disappears when the constructor ends
  this.withdrawalsThisMonth = 0;   // ✅ stored on the object
}
```

### J3. Methods need `()`, getters don't

```js
if (this.isEmpty) …       // ❌ the function itself, always truthy, so the `if` always runs
if (this.isEmpty()) …     // ✅ calls the method

s.size()                  // ❌ size is a getter → TypeError
s.size                    // ✅
```

### J4. Arguments are matched by position, not by name

```js
class Rectangle extends Shape {
  constructor(name, width, height) { … }   // ❌ new Rectangle(4, 5) → name=4, width=5, height=undefined
  constructor(width, height) { … }         // ✅ only list what callers pass in
}
```

### J5. Object shorthand only works when the variable has the right name

`{ name }` means `{ name: name }`. The **key** must be the option Playwright expects.

```js
for (const radioName of BROWSERS) {
  page.getByRole('radio', { radioName })          // ❌ unknown option, ignored → matches ALL radios
  page.getByRole('radio', { name: radioName })    // ✅
}
```

### J6. A string is not a one-item array

```js
const list = names.length ? names : "Sauce Labs Backpack";    // ❌ ...list spreads into letters; .map doesn't exist
const list = names.length ? names : ["Sauce Labs Backpack"];  // ✅
```

### J7. Rest parameters `...` and spreading

`...` in a **definition** collects arguments into an array. `...` in a **call** spreads an array into separate arguments.

```js
async addToCart(...names) { … }

addToCart(["Backpack", "Bike Light"]);       // ❌ one argument that's an array → names = [[…]]
addToCart(...["Backpack", "Bike Light"]);    // ✅
addToCart("Backpack", "Bike Light");         // ✅
```

JSDoc for a rest parameter: `@param {...string} names`, not `{string[]}`.

### J8. `.sort()` and `.reverse()` change the original array

```js
const sorted = actual.sort();             // ❌ sorts `actual` too, so comparing them always passes
const sorted = [...actual].sort();        // ✅ sort a copy

PRODUCTS.reverse();                       // ❌ flips the shared data for every later test
PRODUCTS.map((p) => p.name).reverse();    // ✅ .map already made a new array
```

Sorting numbers needs `(a, b) => a - b`. Without it, they sort as text, and `"9.99"` lands after `"49.99"`.

### J9. A property and a method with the same name

The property set in the constructor wins, so the method can't be called.

```js
this.openMenu = page.getByRole("button", …);  // property
async openMenu() { … }                         // ❌ openMenu() → "is not a function"

this.menuButton = page.getByRole("button", …); // ✅ noun for the locator
async openMenu() { await this.menuButton.click(); }   // verb for the action
```

The same goes for inherited names: a child class can't turn `BasePage`'s `title` locator into a string (`this.title = "Your Cart"`). Use a new name instead.

### J10. `async` on a method that only returns a locator

An `async` function always returns a Promise, so you can't chain onto it.

```js
async item(name) { return this.items.filter({ hasText: name }); }   // ❌ item(n).getByRole → not a function
item(name) { return this.items.filter({ hasText: name }); }         // ✅
```

**Rule:** returns a locator → no `async`. Clicks, fills, reads or checks the page → `async`.

### J11. Escaping is for regexes, not strings

```js
await page.goto("/inventory\.html");             // ❌ needless backslash in a string
await page.goto("/inventory.html");              // ✅
await expect(page).toHaveURL(/inventory\.html/); // ✅ in a regex, `.` means "any character", so escape it
```

Also escape `?` in a regex: `/inventory-item\.html\?id=/`.

### J12. `.find()` can return `undefined`

```js
const product = PRODUCTS.find((p) => p.name === name);
product?.name                                    // ❌ hides a typo, then fails later and confusingly
if (!product) throw new Error(`${name} not found`);   // ✅ fail loudly, right away
```

In tests, prefer **failing early** to `?.`.

### J13. Printing a `$` before a value

```js
`Shipping: ${cost}`      // → "Shipping: 9.99"
`Shipping: $${cost}`     // ✅ → "Shipping: $9.99": the first $ is printed, ${…} inserts the value
```

For money you calculated, use `.toFixed(2)` (`29.99 + 9.99` = `39.980000000000004`). For numbers you compare, use `toBeCloseTo(value, 2)`.

### J14. Order matters

```js
await page.getByTestId("username").fill(user);   // ❌ nothing to fill yet
await page.goto("/");                            //    …and goto would wipe it anyway

await page.goto("/");                            // ✅ open the page, THEN interact
await page.getByTestId("username").fill(user);
```

Also: `super()` before using `this`, and declare `const` data before a loop that **creates tests** from it.

### J15. A missing bracket breaks the whole file

```js
await expect(page).toHaveURL(infoPage.url;    // ❌ every test in the file fails with SyntaxError
await expect(page).toHaveURL(infoPage.url);   // ✅
```

When a whole file suddenly fails, look for a red squiggle. **Format Document** (Shift+Alt+F) exposes misplaced braces.

---

## Playwright

### P1. Missing `await`

Anything that touches the page needs `await`: actions, your own `async` helpers, and `expect(locator)` / `expect(page)`.

```js
shoppingCartLink.click();                        // ❌ starts it, doesn't wait for it
goToMonth(calendar, "October 2027");             // ❌ the next line runs too early
expect(addToCartBtn(name)).toBeVisible();        // ❌ the check may never run

await shoppingCartLink.click();                  // ✅
await goToMonth(calendar, "October 2027");       // ✅
await expect(addToCartBtn(name)).toBeVisible();  // ✅
```

`expect(value)` on a number, string or array you've **already read** doesn't need `await`.

### P2. `.forEach` doesn't wait for `async` callbacks

```js
ENABLED.forEach(async (name) => { await page.getByLabel(name).check(); });   // ❌ waits for none
for (const name of ENABLED) { await page.getByLabel(name).check(); }         // ✅
```

It can even pass by luck, when a retrying `expect` comes after it. Always use `for…of`.

### P3. A timeout means nothing matched

Read the locator in the error message. The usual causes:

```js
getByRole("button", { name: "Add tocart" })        // typo → "Add to cart"
getByRole("group", { name: "Giftwrap" })           // page says "Gift wrap?"
getByRole("button", { name: "Next button" })       // button says "Next month"
```

Other causes: you're on the wrong page (no "Add to cart" in the cart), the element changed state (it already says "Remove"), or a menu isn't open, so the link is hidden.

### P4. Strict mode: the locator matches too much

Read the list of matches in the error, find what makes yours different, and narrow by that:

| The matches differ in… | Fix |
|---|---|
| **where** they are | search inside a parent: `cartPage.item(name).getByRole(...)`, `getByRole("region", { name: "Settings" })` |
| one name **contains** another | `exact: true` |
| **what kind** of element | use the role: `getByRole("link", { name: "Contact" })` |
| **what's inside** them | `.filter({ has: page.getByRole("cell", { name: "Active", exact: true }) })` |

Avoid fixing strict mode with `.first()` / `.nth()` unless position is what you're testing.

### P5. `hasText` matches substrings, ignoring case

```js
.filter({ hasText: "Ann Lee" })     // ❌ also matches "Ann Leeds"
.filter({ hasText: "Active" })      // ❌ also matches "Inactive"
.filter({ has: page.getByRole("cell", { name: "Active", exact: true }) })   // ✅
```

### P6. `toHaveCount` vs. `toHaveText`

```js
await expect(cartBadge).toHaveCount(1);     // ❌ "one badge exists": passes even if it says 5
await expect(cartBadge).toHaveText("1");    // ✅ "the badge says 1"
await expect(cartBadge).toHaveCount(0);     // ✅ "no badge at all"
```

### P7. `toBeTruthy()` doesn't check the page

```js
expect(addToCartBtn).toBeTruthy();                       // ❌ checks the function exists, always passes
await expect(addToCartBtn(product.name)).toBeVisible();  // ✅
```

For anything on the page, use the retrying checks: `toBeVisible`, `toHaveText`, `toHaveCount` and so on.

### P8. `toHaveValue` vs. `toHaveText`

| Element | Check |
|---|---|
| `<input>`, `<select>`, `<textarea>`: what's typed or selected | `toHaveValue("Zorry")` |
| anything else (div, span, h1, p…): the text shown | `toHaveText("1")` |

Both take **strings**: `toHaveText("1")`, not `1`.

### P9. `toHaveText` with a string means the **whole** text

```js
await expect(title).toHaveText("Checkout: Complete");    // ❌ the page says "Checkout: Complete!"
await expect(title).toHaveText("Checkout: Complete!");   // ✅
await expect(row).toContainText("Mia Chen");             // ✅ when you mean "contains"
```

It also means whole **rows** fail: `items` (the full row) is not `itemNames`.

### P10. Reading text doesn't wait: wait first, then read

`textContent()` and `allTextContents()` read once, right now.

```js
await inventoryPage.sortBy("Price (low to high)");
const names = await itemNames.allTextContents();                // ❌ may read the OLD order

await inventoryPage.sortBy("Price (low to high)");
await expect(itemNames.first()).toHaveText("Sauce Labs Onesie"); // ✅ wait for the new order
const names = await itemNames.allTextContents();
```

Same with counts: `toHaveCount(6)` **before** `.all()` or `allTextContents()`.

### P11. A locator is a thing, not an action

```js
await inventoryPage.cartLink;           // ❌ does nothing
await inventoryPage.cartLink.click();   // ✅
await inventoryPage.openCart();         // ✅
```

### P12. `test.slow()` doesn't extend an `expect`

`test.slow()` triples the **test's** limit. An assertion still gives up after its own 5 seconds.

```js
await expect(page).toHaveURL(inventoryPage.url, { timeout: 15000 });   // ✅ more time for THIS check
```

### P13. Save `page` before creating locators from it

```js
test.beforeEach(async ({ page: p }) => {
  shoppingCartLink = page.getByTestId("shopping-cart-link");   // ❌ uses the OLD/empty page
  page = p;

  page = p;                                                    // ✅ save first
  shoppingCartLink = page.getByTestId("shopping-cart-link");
});
```

A locator is tied to the page it was created from. With page objects, this problem disappears.

### P14. Tests must not depend on what an earlier part left behind

```js
await goToCheckout();       // adds the Backpack
await infoPage.cancel();    // now on the cart, Backpack already added
await goToCheckout();       // ❌ tries to add it again from the cart page → timeout
await cartPage.checkout();  // ✅ continue from where you are, or split into two tests
```

Every test starts fresh from `beforeEach`. Helpers like `goToCheckout` assume that fresh start.

### P15. Make URL checks specific enough

```js
await expect(page).toHaveURL(/saucedemo\.com/);     // ❌ matches every page on the site
await expect(page).toHaveURL(/saucedemo\.com\/$/);  // ✅ `$` means "ends here": the login page only
```

### P16. `getByRole` only finds real roles

- `getByRole("heading")` finds `<h1>`–`<h6>`, not a `<span class="title">`. Use `getByTestId("title")`.
- It ignores hidden elements, such as a link inside a closed menu.
- `selectOption()` only works on a real `<select>`. For custom dropdowns, click to open, then click the option.
- `page.locator()` takes a CSS **string**: `page.locator(page.getByLabel(…))` or `page.locator({ label: … })` → `selector: expected string`.

### P17. New tabs: listen before you click

```js
const popupPromise = page.waitForEvent("popup");   // 1. start listening (no await)
await page.getByTestId("social-linkedin").click(); // 2. click
const newTab = await popupPromise;                 // 3. get the tab
```

For external sites (X, LinkedIn, saucelabs.com), checking `href` and `target="_blank"` is more reliable than loading them.

### P18. Test names must be unique and match the plan

A copied test kept "CA-01 cart shows added items" for a checkout test. Use one format everywhere: `"CO-01 Go to checkout"`.

### P19. Copy dropdown labels from the page

**Symptom:** the country never gets selected, so the address lookup never runs, and the test times out on a later step.

```js
country: "United States of America",         // ❌ typed from memory
country: "United States of America (the)",   // ✅ copied from the <option>
```

`selectOption({ label })` needs the **exact** text. Copy it from DevTools or the UI mode snapshot. If the label is awkward, select by the option's `value` instead.

### P20. Only wait for what you know will happen

**Symptom:** the negative tests (a required field left empty) time out waiting for the street.

```js
if (lookupReady) await this.fillForAddressLookup(user);   // ❌ fills only sometimes…
await expect(this.street).not.toBeEmpty();               // ❌ …but always waits

await this.fillForAddressLookup(user);                     // ✅ always fill (skips empty values)
if (lookupReady) await expect(this.street).not.toBeEmpty(); // ✅ wait only when the lookup will run
```

`lookupReady` must list **everything** the site needs before it runs the lookup (on Toolshop registration: name, date of birth, country, postal code and house number).

### P21. Forms that fill themselves

An address lookup fills several fields, and not always all at once, so:

- **Wait for every field you're about to overwrite.** If you wait only for the street, the city can be refilled *after* you've cleared it.
- **Don't wait for a field the site doesn't reliably fill.** The lookup sometimes returns no state, so waiting for it times out. Fill it yourself, then **check** it:

```js
if (lookupReady) {
  await expect(this.street).not.toBeEmpty({ timeout: 15_000 });
  await expect(this.city).not.toBeEmpty({ timeout: 15_000 });
}
if (address.state !== undefined) await this.state.fill(address.state);
if (address.state !== undefined) await expect(this.state).toHaveValue(address.state);   // a late lookup didn't overwrite it
```

- **Use `!== undefined`, not `if (value)`, for fields you overwrite.** `if ("")` is false, so `city: ""` would be skipped and the looked-up city would stay.
- **`clear()` doesn't fix a timing problem.** It's the same as `fill("")`.

### P22. Fields with a maximum length cut your data silently

The validation code field takes 4 characters. `fill("ABCD1234")` leaves `"ABCD"` with no error. The test runs with different data than you think. Check field limits by hand, and keep test data within them.

### P23. Dates in test data go stale

A card that expires `"12/2026"` is valid in December 2026 and **expired** two weeks later, and the test suddenly fails. Use a date far in the future (`"12/2030"`) or calculate it (`new Date().getFullYear() + 3`).

---

## Flaky Tests

A **flaky** test passes sometimes and fails sometimes, with no code change. It's almost always a **timing** problem: the test acts before the page is ready. Find it with:

```bash
npx playwright test -g "MN-02" --repeat-each=10 --trace=retain-on-failure
npx playwright show-report      # open the failed run → its trace shows the page at each step
```

### F1. A navigation interrupted by a redirect

**Symptom:** `page.goto: Navigation to "…/inventory.html" is interrupted by another navigation to "…/"`, sometimes.

Two navigations overlap: either the previous click (Logout) is still navigating, or the page redirects with JavaScript while `goto` waits for it to load.

```js
await inventoryPage.menu.logout();
await page.goto("/inventory.html");                            // ❌ races the logout and the redirect

await inventoryPage.menu.logout();
await expect(loginPage.page).toHaveURL(loginPage.url);         // ✅ 1. let the first navigation finish
await page.goto("/inventory.html", { waitUntil: "commit" });   // ✅ 2. don't wait for a page that redirects away
await expect(page).toHaveURL(loginPage.url);                   //    3. the retrying check waits for the redirect
```

`waitUntil: "commit"` = continue as soon as the server starts answering. Use it when you `goto` a page you expect to be sent away from (LG-07, MN-02).

### F2. A lost click: the page wasn't listening yet

**Symptom:** the click "worked" (no error), but nothing happened, and the **next** step times out (e.g. the menu never opened, so the About or Logout link is "not visible").

On React sites, a button can be visible before its click handler is attached. A click in that moment does nothing. Make the action **check its own result, and retry**:

```js
async open() {
  await this.openButton.click();                  // ❌ one try; if it's lost, the next step fails
}

async open() {
  await expect(async () => {                      // ✅ repeat the whole block until it passes
    await this.openButton.click();
    await expect(this.logoutLink).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });
}
```

Put the retry **in the page object**, so every test that opens the menu is protected.

### F3. Checking the URL isn't the same as "the page has loaded"

**Symptom:** the first action after login or after navigating fails sometimes, even though the URL check before it passed.

The URL changes **before** the content renders. Setup methods should also wait for something that proves the content is there:

```js
async loginAs(user = USERS.standard) {
  await this.goto();
  await this.login(user, PASSWORD);
  await expect(this.page).toHaveURL(/inventory\.html/);
  await expect(this.page.getByTestId("inventory-item").first()).toBeVisible();   // ✅ products have loaded
}
```

The same goes for steps in a row: after each navigation, check you **arrived** before acting:

```js
await productPage.backToProducts();
await expect(inventoryPage.page).toHaveURL(inventoryPage.url);          // ✅ arrived
await expect(inventoryPage.removeButton(product.name)).toBeVisible();   // then check
```

### F4. Retries are a safety net, not the fix

Fix the cause first (F1–F3). Then one retry on CI helps with a slow network on a public site, and the report still marks those tests as **flaky**, so nothing is hidden:

```js
// playwright.config.js
retries: process.env.CI ? 1 : 0,
trace: "on-first-retry",
```

**Done means stable:** `npx playwright test --repeat-each=3` passes in every browser.

---

## Page Objects

### O1. One class per page, and use the object for the page you're on

```js
await inventoryPage.openProduct(name);
await expect(inventoryPage.itemNames).toHaveText(name);   // ❌ works by coincidence, reads wrong
await expect(productPage.name).toHaveText(name);          // ✅
```

Don't create `new BasePage(page)` in tests. It exists only to be extended.

### O2. Inherit; don't repeat

- `super(page)` already sets `this.page`, so don't set it again in the child.
- Shared parts go up a level: the header and menu in `BasePage`, product rows in `ProductListPage`.
- Pieces that appear on many pages (a menu, a footer) can be **components**: `this.menu = new SideMenu(page)`.

### O3. What goes where

| Kind of thing | Where | Examples |
|---|---|---|
| how to **find and use** the page | page object | locators, `url`, `login()`, `addToCart()` |
| what the **right answer** is | `data/` (or the spec, if only one test uses it) | messages, products, users |
| what's **being tested** | spec | the steps and the `expect`s |

### O4. One job per method

`fillUserInfo()` that also clicked Continue broke the tests that needed to fill without continuing. Keep it to: `fillUserInfo()` only fills, and `continueToOverview()` only clicks.

### O5. A navigation method may check that it arrived

`loginAs`, `goToCheckout` and `openProduct` end with a URL check. That's setup, so it fails clearly at the right step. Everything else is checked in the tests, and each check lives in **one** place (not in both the method and the test).

### O6. A method that tests the thing vs. one that sets it up

`login(user, pass)` doesn't check the result, because the error tests need to fail on purpose. `loginAs(user)` checks success, because it's only setup.

---

## Setup & Tooling

### S1. Import paths: `./` vs. `../`

`./` = this file's folder. `../` = one folder up. Paths are relative to **the file doing the importing**.

```js
// tests/login.spec.js and pages/LoginPage.js both reach data/ the same way:
import { USERS } from "../data/users.js";
```

On Linux, **capitals matter**: `Pages/` ≠ `pages/`. Use lowercase folder names.

### S2. Folder and file mix-ups in VS Code

- `pages / LoginPage.js` on one line with an arrow means `LoginPage.js` is a **folder**. **New Folder** turns every part of `pages/LoginPage.js` into a folder; use **New File**.
- `Pages/Pages` means a folder nested inside one with the same name.
- Put only specs in `tests/`. `pages/` and `data/` sit beside it.
- Never import from a `.spec.js` file. Shared code goes in its own file.

### S3. Exporting and importing

```js
module.exports = PASSWORD;            // ❌ the next line replaces it
module.exports = { PASSWORD, USERS }; // ✅ CommonJS: one object
export const PASSWORD = "secret_sauce";   // ✅ ES modules: export each, or `export { A, B }`
```

JSON files need: `import PRODUCTS from "./products.json" with { type: "json" };`. JSON can't hold functions, regexes or comments.

### S4. `// @ts-check` warnings

- "implicitly has type any" → add JSDoc: `/** @param {string} name */`, `/** @type {import('@playwright/test').Locator} */`.
- No autocomplete in a class → type the constructor: `/** @param {import('@playwright/test').Page} page */`.
- Shortcut: **Ctrl+.** → "Infer parameter types from usage", or set `"noImplicitAny": false` in `jsconfig.json`.

### S5. Rename through VS Code

**F2** renames a symbol everywhere. Renaming or moving a file in the Explorer offers to update imports. Editing names by hand leaves other files pointing at the old one.

### S6. Not mistakes, just Prettier

The comma after the last argument (`toHaveCount(\n products.length,\n)`) is Prettier's trailing comma. It's valid JavaScript. Set `"trailingComma": "es5"` in `.prettierrc` to stop it in function calls.
