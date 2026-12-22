# Playwright & JavaScript Cheat Sheet

Lessons from building the Sauce Demo and Toolshop test suites. Three ways in:

1. **[Something's wrong?](#1-somethings-wrong)** Start from what you see, and jump to the cause.
2. **[Rules](#2-rules)** One page of short rules to keep in mind while writing tests.
3. **[Reference](#3-reference)** The full entries with code, for when you need the details.

Entries you've mastered live in the **[Archive](#archive)** at the bottom.

---

## 1. Something's wrong?

| You see | Most likely cause | Go to |
|---|---|---|
| `Timeout … waiting for locator` | the locator matches **nothing**: typo, wrong page, element hidden, `id` vs `data-test` | [P3](#p3-a-timeout-means-nothing-matched), [P27](#p27-no-test-id-and-no-role) |
| `strict mode violation … resolved to 2 elements` | the locator matches **too much** | [P4](#p4-strict-mode-the-locator-matches-too-much) |
| `… is not a function` | missing `()`, a locator used as a method, or `async` returning a Promise | [J3](#j3-methods-need--getters-dont), [J9](#j9-a-property-and-a-method-with-the-same-name), [J10](#j10-async-on-a-method-that-only-returns-a-locator) |
| `Cannot read properties of undefined` | something wasn't set yet: a `.find()` result, an unpassed argument | [J12](#j12-find-can-return-undefined) |
| `Expected has value: undefined` / `expected value must be a string` | a renamed key; the test still uses the old name | [J16](#j16-a-renamed-key-leaves-undefined-behind) |
| `received value must be a number` / comparing a Promise | missing `await` inside `expect(...)` | [P1](#p1-missing-await) |
| `… is not assignable to parameter of type …` | the JSDoc type requires fields you skip on purpose, or a value can be `undefined` | [S7](#s7-optional-fields-partial-and-typedef), [J18](#j18-match-can-return-undefined) |
| `ReferenceError: x is not defined` | missing `this.`, or a variable outside its scope | [J1](#j1-thisproperty-vs-a-plain-variable) |
| `Cannot find module` | wrong import path or capitals | [S1](#s1-import-paths--vs-) |
| `SyntaxError` and the whole file fails | a missing bracket, brace or `...` | [J15](#j15-a-missing-bracket-breaks-the-whole-file), [J7](#j7-rest-parameters--and-spreading) |
| No autocomplete, no auto-import | `jsconfig.json` missing, or a broken JSDoc comment | [S8](#s8-every-project-needs-jsconfigjson), [S9](#s9-one--per-jsdoc-comment) |
| Test passes but checks nothing | missing `await`, `toBeTruthy()` on a locator, `toHaveCount` instead of the text, a wait for something already there | [P1](#p1-missing-await), [P7](#p7-tobetruthy-doesnt-check-the-page), [P6](#p6-tohavecount-vs-tohavetext), [F8](#f8-a-wait-must-prove-something-changed) |
| A field the site fills itself stays empty, the wait times out | dropdown label doesn't match, a wait without a guard, a field the site doesn't always fill | [P19](#p19-copy-dropdown-labels-from-the-page), [P20](#p20-only-wait-for-what-you-know-will-happen), [P21](#p21-forms-that-fill-themselves) |
| `Test timeout of 30000ms exceeded` on a step that normally works | a long test ran out of its total time | [F9](#f9-a-long-test-runs-out-of-time-as-a-whole) |
| The element is on screen, but the check times out | the locator doesn't match it (case, `id` vs `data-test`) | [P28](#p28-you-can-see-it-but-the-locator-cant), [P27](#p27-no-test-id-and-no-role) |
| A value you typed gets replaced ("Received: Flatley Via") | the page's lookup wrote over it | [P21](#p21-forms-that-fill-themselves) |
| `waitForResponse` times out | the request never happened: the action didn't change anything | [P21](#p21-forms-that-fill-themselves), [F8](#f8-a-wait-must-prove-something-changed) |
| Passes sometimes, fails sometimes | a lost click, or acting before the page has loaded | [F2](#f2-a-lost-click-the-page-wasnt-listening-yet), [F3](#f3-checking-the-url-isnt-the-same-as-the-page-has-loaded) |
| Fails in the full run, passes on its own | shared data or a slow site under load | [F7](#f7-parallel-tests-on-a-shared-site), [F5](#f5-dont-build-a-test-on-data-someone-else-controls), [F6](#f6-one-slow-feature-a-longer-timeout-on-that-one-check) |
| A `test.fail()` test "passes", but are you sure? | it may be failing for the wrong reason | [P25](#p25-make-sure-a-testfail-test-fails-for-the-right-reason) |

**Debugging routine:** run the one test (`-g "CK-07"`), open the trace in the report, and look at the page at the failing step. Rerun failures with `npx playwright test --last-failed`.

---

## 2. Rules

**Finding elements**

- Prefer `getByRole`, then `getByTestId`; it finds only real roles, and `getByTestId` reads only `data-test` ([P16](#p16-getbyrole-only-finds-real-roles), [P27](#p27-no-test-id-and-no-role))
- A timeout means nothing matched; strict mode means too much matched ([P3](#p3-a-timeout-means-nothing-matched), [P4](#p4-strict-mode-the-locator-matches-too-much))
- `.filter()` narrows the same kind of thing; chaining looks inside it ([P24](#p24-filter-keeps-the-same-kind-chaining-looks-inside))
- `hasText` matches part of the text, ignoring case ([P5](#p5-hastext-matches-substrings-ignoring-case))
- Copy labels from the page, never from memory ([P19](#p19-copy-dropdown-labels-from-the-page))
- Can see it, but the check can't? Test the locator with Pick locator; watch for case ([P28](#p28-you-can-see-it-but-the-locator-cant))
- Make URL checks specific enough to tell pages apart ([P15](#p15-make-url-checks-specific-enough))

**Waiting and timing**

- Every action and every `expect(locator)` needs `await`; an `async` value needs it inside `expect(...)` ([P1](#p1-missing-await))
- Reading text doesn't wait: wait with an assertion first, then read ([P10](#p10-reading-text-doesnt-wait-wait-first-then-read))
- Only wait for what you know will happen ([P20](#p20-only-wait-for-what-you-know-will-happen))
- A wait must prove something **changed**; a prefilled value proves nothing ([F8](#f8-a-wait-must-prove-something-changed))
- Listen before you act (`waitForResponse`), and filter by method ([P26](#p26-listen-for-the-real-request-not-the-browsers-preflight))
- Check you arrived after every navigation, and that the content loaded, not just the URL; `goto()` doesn't check the content ([F3](#f3-checking-the-url-isnt-the-same-as-the-page-has-loaded), [O5](#o5-a-navigation-method-may-check-that-it-arrived))
- A click can be lost; let the action check its own result ([F2](#f2-a-lost-click-the-page-wasnt-listening-yet))

**Assertions**

- `toHaveCount` counts elements; `toHaveText` reads them ([P6](#p6-tohavecount-vs-tohavetext))
- `toHaveValue` / `inputValue()` for inputs; `toHaveText` / `textContent()` for everything else ([P8](#p8-tohavevalue-vs-tohavetext))
- `toHaveText` with a string means the whole text ([P9](#p9-tohavetext-with-a-string-means-the-whole-text))
- `toBeTruthy()` on a locator checks nothing ([P7](#p7-tobetruthy-doesnt-check-the-page))
- Check the setup worked before the real assertion ([F5](#f5-dont-build-a-test-on-data-someone-else-controls))
- Verify a `test.fail()` test fails on the right line ([P25](#p25-make-sure-a-testfail-test-fails-for-the-right-reason))

**Forms and test data**

- Forms that fill themselves: let them fill, wait for their network response, don't type over them ([P21](#p21-forms-that-fill-themselves))
- Changing a value? Check its starting value first ([F8](#f8-a-wait-must-prove-something-changed))
- Field limits cut data silently; dates in data go stale ([P22](#p22-fields-with-a-maximum-length-cut-your-data-silently), [P23](#p23-dates-in-test-data-go-stale))
- Don't rely on data someone else controls; use `newUser()` for stored data ([F5](#f5-dont-build-a-test-on-data-someone-else-controls))
- Each test sets up what it needs; don't depend on an earlier test ([P14](#p14-tests-must-not-depend-on-what-an-earlier-part-left-behind))
- Valid data with one field broken: `{ ...VALID, field: bad }`, override last ([J7](#j7-rest-parameters--and-spreading))

**Page objects**

- One class per page; use the object for the page you're on ([O1](#o1-one-class-per-page-and-use-the-object-for-the-page-youre-on))
- Page objects know *how*; tests and data decide *what* ([O3](#o3-what-goes-where), [O7](#o7-page-objects-know-how-tests-and-data-decide-what))
- One job per method; read what a method already does ([O4](#o4-one-job-per-method), [O9](#o9-dont-do-the-same-step-twice))
- `login()` doesn't check, `loginAs()` does: test vs. setup ([O6](#o6-a-method-that-tests-the-thing-vs-one-that-sets-it-up))
- One button with two jobs: one locator, two methods ([O8](#o8-one-button-two-jobs-one-locator-two-methods))
- Use the page object from `beforeEach`; inherit, don't repeat ([O10](#o10-use-the-page-object-from-beforeeach), [O2](#o2-inherit-dont-repeat))

**JavaScript**

- `this.` for anything the object keeps ([J1](#j1-thisproperty-vs-a-plain-variable))
- Arguments match by position; order in the code matters ([J4](#j4-arguments-are-matched-by-position-not-by-name), [J14](#j14-order-matters))
- A missing key, `.find()` or `.match()` gives `undefined`, not an error ([J16](#j16-a-renamed-key-leaves-undefined-behind), [J12](#j12-find-can-return-undefined), [J18](#j18-match-can-return-undefined))
- Arrays: loop directly; objects: `Object.values()` ([J17](#j17-loop-over-an-array-directly-over-an-object-with-objectvalues))

**Flakiness and the shared site**

- Retries are a safety net, not the fix ([F4](#f4-retries-are-a-safety-net-not-the-fix))
- One slow feature: a longer timeout on that check; a slow site: `expect.timeout` in the config ([F6](#f6-one-slow-feature-a-longer-timeout-on-that-one-check))
- Limit workers; fails only in full runs → look at the trace ([F7](#f7-parallel-tests-on-a-shared-site))
- Long end-to-end tests: `test.slow()` ([F9](#f9-a-long-test-runs-out-of-time-as-a-whole))

**Tooling**

- `jsconfig.json` in every project; import paths are relative to the importing file ([S8](#s8-every-project-needs-jsconfigjson), [S1](#s1-import-paths--vs-))
- `// @ts-check` warnings: add JSDoc, `Partial<>` or a `@typedef` that matches reality; checks go in the `if` itself ([S4](#s4--ts-check-warnings), [S7](#s7-optional-fields-partial-and-typedef))
- Rename with F2 ([S5](#s5-rename-through-vs-code))

---

## 3. Reference

### JavaScript

#### J1. `this.property` vs. a plain variable

Inside a class, the object's own data always needs `this.`. Parameters and `let`/`const` variables don't.

```js
withdrawalsThisMonth++;            // ❌ ReferenceError: looks for a local variable
this.withdrawalsThisMonth++;       // ✅

if (this.balance - this.amount …)  // ❌ `amount` is a parameter, not a property → undefined → NaN
if (this.balance - amount …)       // ✅
```

**Rule:** set in the constructor (`this.x = …`) → use `this.x`. A parameter or local variable → use its plain name.

#### J3. Methods need `()`, getters don't

```js
if (this.isEmpty) …       // ❌ the function itself, always truthy, so the `if` always runs
if (this.isEmpty()) …     // ✅ calls the method

s.size()                  // ❌ size is a getter → TypeError
s.size                    // ✅
```

#### J4. Arguments are matched by position, not by name

```js
class Rectangle extends Shape {
  constructor(name, width, height) { … }   // ❌ new Rectangle(4, 5) → name=4, width=5, height=undefined
  constructor(width, height) { … }         // ✅ only list what callers pass in
}
```

#### J7. Rest parameters `...` and spreading

`...` in a **definition** collects arguments into an array. `...` in a **call** spreads an array into separate arguments.

```js
async addToCart(...names) { … }

addToCart(["Backpack", "Bike Light"]);       // ❌ one argument that's an array → names = [[…]]
addToCart(...["Backpack", "Bike Light"]);    // ✅
addToCart("Backpack", "Bike Light");         // ✅
```

JSDoc for a rest parameter: `@param {...string} names`, not `{string[]}`.

`...` inside `{ }` copies an object's fields into a new object. Put the override **last**, so it wins:

```js
{ PAYMENTS.creditCard, holderName: "123" }      // ❌ SyntaxError: the dots are missing
{ ...PAYMENTS.creditCard, holderName: "123" }   // ✅ all card fields, then one replaced
{ ...ADDRESS, city: "" }                        // ✅ same idea: valid data with one field broken
```

#### J9. A property and a method with the same name

The property set in the constructor wins, so the method can't be called.

```js
this.openMenu = page.getByRole("button", …);  // property
async openMenu() { … }                         // ❌ openMenu() → "is not a function"

this.menuButton = page.getByRole("button", …); // ✅ noun for the locator
async openMenu() { await this.menuButton.click(); }   // verb for the action
```

The same goes for inherited names: a child class can't turn `BasePage`'s `title` locator into a string (`this.title = "Your Cart"`). Use a new name instead.

#### J10. `async` on a method that only returns a locator

An `async` function always returns a Promise, so you can't chain onto it.

```js
async item(name) { return this.items.filter({ hasText: name }); }   // ❌ item(n).getByRole → not a function
item(name) { return this.items.filter({ hasText: name }); }         // ✅
```

**Rule:** returns a locator → no `async`. Clicks, fills, reads or checks the page → `async`.

#### J12. `.find()` can return `undefined`

```js
const product = PRODUCTS.find((p) => p.name === name);
product?.name                                    // ❌ hides a typo, then fails later and confusingly
if (!product) throw new Error(`${name} not found`);   // ✅ fail loudly, right away
```

In tests, prefer **failing early** to `?.`.

#### J14. Order matters

```js
await page.getByTestId("username").fill(user);   // ❌ nothing to fill yet
await page.goto("/");                            //    …and goto would wipe it anyway

await page.goto("/");                            // ✅ open the page, THEN interact
await page.getByTestId("username").fill(user);
```

Also: `super()` before using `this`, and declare `const` data before a loop that **creates tests** from it.

#### J15. A missing bracket breaks the whole file

```js
await expect(page).toHaveURL(infoPage.url;    // ❌ every test in the file fails with SyntaxError
await expect(page).toHaveURL(infoPage.url);   // ✅
```

When a whole file suddenly fails, look for a red squiggle. **Format Document** (Shift+Alt+F) exposes misplaced braces.

#### J16. A renamed key leaves `undefined` behind

**Symptom:** `Error: expected value must be a string or regular expression. Expected has value: undefined`.

```js
// messages.js
export const REGISTER_ERRORS = { pwdRules: "…" };   // renamed

// register.spec.js
REGISTER_ERRORS.PwdRules   // ❌ old name → undefined, no error until the assertion
```

Reading a key that doesn't exist gives `undefined`, not an error. Search for the old name (Ctrl+Shift+F), and rename with **F2** next time ([S5](#s5-rename-through-vs-code)).

#### J17. Loop over an array directly; over an object with `Object.values()`

```js
const BAD_CARDS = [ {…}, {…} ];                    // an array: only ever looped over
for (const bad of BAD_CARDS) { … }

export const PAYMENTS = { creditCard: {…}, giftCard: {…} };   // an object: also picked by name
PAYMENTS.creditCard                                // one, by name
for (const payment of Object.values(PAYMENTS)) { … }   // all of them
```

Use an **object** when tests look items up by name, an **array** when they're only looped over.

Unpacking in the loop (**destructuring**) is optional shorthand: `for (const { name, error } of BAD_CARDS)` is the same as `const name = bad.name; const error = bad.error;`. Pick one style per file.

#### J18. `.match()` can return `undefined`

**Symptom:** `Argument of type 'string | undefined' is not assignable to parameter of type 'string'`.

```js
const invoice = text?.match(/INV-\d+/)?.[0];
if (!invoice) throw new Error("No invoice number in the confirmation message");   // ✅ now it's a string
await invoicesPage.openInvoice(invoice);
```

Don't silence it with `?? ""`: `filter({ hasText: "" })` matches **every** row.

---

### Playwright

#### P1. Missing `await`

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

An `async` method that **returns a value** (like `readAmount()`) needs `await` **inside** `expect(...)`:

```js
expect(page.readAmount(total)).toBeCloseTo(35.99, 2);         // ❌ compares a Promise
expect(await page.readAmount(total)).toBeCloseTo(35.99, 2);   // ✅ read first, then compare
```

#### P3. A timeout means nothing matched

Read the locator in the error message. The usual causes:

```js
getByRole("button", { name: "Add tocart" })        // typo → "Add to cart"
getByRole("group", { name: "Giftwrap" })           // page says "Gift wrap?"
getByRole("button", { name: "Next button" })       // button says "Next month"
```

Other causes: you're on the wrong page (no "Add to cart" in the cart), the element changed state (it already says "Remove"), or a menu isn't open, so the link is hidden.

#### P4. Strict mode: the locator matches too much

Read the list of matches in the error, find what makes yours different, and narrow by that:

| The matches differ in… | Fix |
|---|---|
| **where** they are | search inside a parent: `cartPage.item(name).getByRole(...)`, `getByRole("region", { name: "Settings" })` |
| one name **contains** another | `exact: true` |
| **what kind** of element | use the role: `getByRole("link", { name: "Contact" })` |
| **what's inside** them | `.filter({ has: page.getByRole("cell", { name: "Active", exact: true }) })` |

Avoid fixing strict mode with `.first()` / `.nth()` unless position is what you're testing.

#### P5. `hasText` matches substrings, ignoring case

```js
.filter({ hasText: "Ann Lee" })     // ❌ also matches "Ann Leeds"
.filter({ hasText: "Active" })      // ❌ also matches "Inactive"
.filter({ has: page.getByRole("cell", { name: "Active", exact: true }) })   // ✅
```

#### P6. `toHaveCount` vs. `toHaveText`

```js
await expect(cartBadge).toHaveCount(1);     // ❌ "one badge exists": passes even if it says 5
await expect(cartBadge).toHaveText("1");    // ✅ "the badge says 1"
await expect(cartBadge).toHaveCount(0);     // ✅ "no badge at all"
```

The same with one cell: `expect(quantityCell).toHaveCount(2)` asks "are there 2 cells?". Use `toHaveText("2")`.

#### P7. `toBeTruthy()` doesn't check the page

```js
expect(addToCartBtn).toBeTruthy();                       // ❌ checks the function exists, always passes
await expect(addToCartBtn(product.name)).toBeVisible();  // ✅
```

For anything on the page, use the retrying checks: `toBeVisible`, `toHaveText`, `toHaveCount` and so on.

#### P8. `toHaveValue` vs. `toHaveText`

| Element | Check |
|---|---|
| `<input>`, `<select>`, `<textarea>`: what's typed or selected | `toHaveValue("Zorry")` |
| anything else (div, span, h1, p…): the text shown | `toHaveText("1")` |

Both take **strings**: `toHaveText("1")`, not `1`.

Reading a value works the same way: `inputValue()` for inputs (including **readonly** ones, like the invoice total), `textContent()` for everything else. `textContent()` on an input gives `""`.

#### P9. `toHaveText` with a string means the **whole** text

```js
await expect(title).toHaveText("Checkout: Complete");    // ❌ the page says "Checkout: Complete!"
await expect(title).toHaveText("Checkout: Complete!");   // ✅
await expect(row).toContainText("Mia Chen");             // ✅ when you mean "contains"
```

It also means whole **rows** fail: `items` (the full row) is not `itemNames`.

#### P10. Reading text doesn't wait: wait first, then read

`textContent()` and `allTextContents()` read once, right now.

```js
await inventoryPage.sortBy("Price (low to high)");
const names = await itemNames.allTextContents();                // ❌ may read the OLD order

await inventoryPage.sortBy("Price (low to high)");
await expect(itemNames.first()).toHaveText("Sauce Labs Onesie"); // ✅ wait for the new order
const names = await itemNames.allTextContents();
```

Same with counts: `toHaveCount(6)` **before** `.all()` or `allTextContents()`.

#### P11. A locator is a thing, not an action

```js
await inventoryPage.cartLink;           // ❌ does nothing
await inventoryPage.cartLink.click();   // ✅
await inventoryPage.openCart();         // ✅
```

#### P14. Tests must not depend on what an earlier part left behind

```js
await goToCheckout();       // adds the Backpack
await infoPage.cancel();    // now on the cart, Backpack already added
await goToCheckout();       // ❌ tries to add it again from the cart page → timeout
await cartPage.checkout();  // ✅ continue from where you are, or split into two tests
```

Every test starts fresh from `beforeEach`. Helpers like `goToCheckout` assume that fresh start.

#### P15. Make URL checks specific enough

```js
await expect(page).toHaveURL(/saucedemo\.com/);     // ❌ matches every page on the site
await expect(page).toHaveURL(/saucedemo\.com\/$/);  // ✅ `$` means "ends here": the login page only
```

#### P16. `getByRole` only finds real roles

- `getByRole("heading")` finds `<h1>`–`<h6>`, not a `<span class="title">`. Use `getByTestId("title")`.
- It ignores hidden elements, such as a link inside a closed menu.
- `selectOption()` only works on a real `<select>`. For custom dropdowns, click to open, then click the option.
- `page.locator()` takes a CSS **string**: `page.locator(page.getByLabel(…))` or `page.locator({ label: … })` → `selector: expected string`.

- An `<a>` **with** `href` has the `link` role (`getByRole("link", { name: "Details" })`). An `<a>` **without** `href` has no role, so find it another way (`row.locator("a.btn-danger")`).

#### P18. Test names must be unique and match the plan

A copied test kept "CA-01 cart shows added items" for a checkout test. Use one format everywhere: `"CO-01 Go to checkout"`.

#### P19. Copy dropdown labels from the page

**Symptom:** the country never gets selected, so the address lookup never runs, and the test times out on a later step.

```js
country: "United States of America",         // ❌ typed from memory
country: "United States of America (the)",   // ✅ copied from the <option>
```

`selectOption({ label })` needs the **exact** text. Copy it from DevTools or the UI mode snapshot. If the label is awkward, select by the option's `value` instead.

#### P20. Only wait for what you know will happen

**Symptom:** the negative tests (a required field left empty) time out waiting for the street.

```js
if (lookupReady) await this.fillForAddressLookup(user);   // ❌ fills only sometimes…
await expect(this.street).not.toBeEmpty();               // ❌ …but always waits

await this.fillForAddressLookup(user);                     // ✅ always fill (skips empty values)
if (lookupReady) await expect(this.street).not.toBeEmpty(); // ✅ wait only when the lookup will run
```

`lookupReady` must list **everything** the site needs before it runs the lookup (on Toolshop registration: name, date of birth, country, postal code and house number).

#### P21. Forms that fill themselves

**Symptom:** the value you typed gets replaced ("Received: Flatley Via"), or the next step fails because the form changed under you.

The Toolshop address lookup fills street, city and state after you type a house number. Waiting for "the street isn't empty" **wasn't enough**: a prefilled address passes that check before the lookup answers, and the page can rewrite the fields after you've typed. What finally worked:

1. **Don't type over what the lookup fills.** The tests only need a valid address, so `ADDRESS` holds just country, postal code and house number, and the lookup does the rest (F6: keep tests away from features they aren't testing).
2. **Wait for the lookup's network response**, then for the page to show **its** values:

```js
if (address.country && address.postalCode && address.houseNumber) {
  const lookup = this.page.waitForResponse((r) => r.url().includes("/postcode-lookup"));
  await this.houseNumber.fill("");                    // force a real change, even if it was prefilled
  await this.houseNumber.fill(address.houseNumber);
  await this.houseNumber.blur();                      // the "change" fires now, not when you click the next field
  const data = await (await lookup).json();
  if (data.street) await expect(this.street).toHaveValue(data.street);   // the page has used the answer
  if (data.city) await expect(this.city).toHaveValue(data.city);
  if (data.state) await expect(this.state).toHaveValue(data.state);
}
```

3. **When a test does override a field** (CK-03a's `city: ""`), use `!== undefined`, not `if (value)`, then **check** the value stuck with `toHaveValue`. `if ("")` is false, so `city: ""` would be skipped.

- **`waitForResponse` times out?** The lookup never ran: the fields already held the same values, so nothing changed. That's what the `fill("")` line prevents.
- **`clear()` doesn't fix a timing problem.** It's the same as `fill("")`.

#### P22. Fields with a maximum length cut your data silently

The validation code field takes 4 characters. `fill("ABCD1234")` leaves `"ABCD"` with no error. The test runs with different data than you think. Check field limits by hand, and keep test data within them.

#### P23. Dates in test data go stale

A card that expires `"12/2026"` is valid in December 2026 and **expired** two weeks later, and the test suddenly fails. Use a date far in the future (`"12/2030"`) or calculate it (`new Date().getFullYear() + 3`).

#### P24. `.filter()` keeps the same kind; chaining looks inside

```js
page.getByRole("row").filter({ has: page.getByRole("cell") })   // rows (that have cells)
page.getByRole("row").getByRole("cell")                         // cells (inside rows)

row.filter({ has: cell }).nth(0)     // ❌ still a row: the first row
row.getByRole("cell").nth(0)         // ✅ the first cell in that row
```

`filter({ has: page.getByRole("cell") })` is also how you skip a table's header row: header cells are `columnheader`, not `cell`.

#### P25. Make sure a `test.fail()` test fails for the right reason

`test.fail()` accepts **any** failure, including a typo in a locator. Once, comment out the `test.fail(...)` line, run the test, and check it fails **on the line that shows the bug**. Then put it back. A short timeout on that check keeps the expected failure quick: `{ timeout: 2000 }`.

#### P26. Listen for the real request, not the browser's preflight

Calls to another domain (the site's API) can be preceded by an `OPTIONS` "permission check". Filter by method so `waitForResponse` doesn't catch it:

```js
const response = page.waitForResponse(
  (r) => r.url().includes("/users/login") && r.request().method() === "POST",
);
await loginPage.login(email, "wrongPwd");
await response;     // this attempt was really counted
```

#### P27. No test id and no role

- **You know the exact text** (an error message): `page.getByText(message)`. Add `{ exact: true }` if one message is part of another.
- **You need one field's box** (even an empty one): go up from the field to its parent, then down to the box:
  `this.cardHolderName.locator("..").locator(".alert-danger")`.
- **An `id` attribute** (not `data-test`): `page.locator("#invoice-number")`. `getByTestId` only reads `data-test`.

#### P28. You can see it, but the locator can't

**Symptom:** the element is clearly on the screen (in the trace, or by hand), but the check times out.

Then the **locator** is the problem, not the page. Test it on its own: in UI mode, use **Pick locator**, or type the locator into the **Locator** tab, and see what lights up. Nothing highlighted → compare the locator with the real attribute, letter by letter.

The case that caught us: favorite cards have **lowercase** ids (`favorite-01mafv96…`), but the `ULID` pattern only allowed uppercase. Add the `"i"` flag (ignore case):

```js
this.cards = page.getByTestId(new RegExp(`^favorite-${ULID}$`, "i"));
```

---

### Flaky Tests


A **flaky** test passes sometimes and fails sometimes, with no code change. It's almost always a **timing** problem: the test acts before the page is ready. Find it with:

```bash
npx playwright test -g "MN-02" --repeat-each=10 --trace=retain-on-failure
npx playwright show-report      # open the failed run → its trace shows the page at each step
```

#### F2. A lost click: the page wasn't listening yet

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

#### F3. Checking the URL isn't the same as "the page has loaded"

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

#### F4. Retries are a safety net, not the fix

Fix the cause first (F1–F3). Then one retry on CI helps with a slow network on a public site, and the report still marks those tests as **flaky**, so nothing is hidden:

```js
// playwright.config.js
retries: process.env.CI ? 1 : 0,
trace: "on-first-retry",
```

**Done means stable:** `npx playwright test --repeat-each=3` passes in every browser.

Rerun only what failed: `npx playwright test --last-failed`.

#### F5. Don't build a test on data someone else controls

The billing form for the shared `customer2` account was prefilled, but with no postal code, house number or state. A test that relied on it couldn't proceed, and a "button is disabled" check passed **for the wrong reason**. Shared accounts change, and the database resets every hour. Fill in what the test needs, and **check the setup** before the real assertion:

```js
await checkoutPage.fillAddress({ ...ADDRESS, city: "" });
await expect(checkoutPage.city).toHaveValue("");                     // ✅ the setup really worked
await expect(checkoutPage.proceedBillingButton).toBeDisabled();      // now this proves something
```

End-to-end tests that check **stored data** (an order, an invoice) use a new user from `newUser()`. A shared account's cart can change under them while other tests run.

#### F6. One slow feature: a longer timeout on that one check

The address lookup sometimes takes longer than 5 seconds. Give **that assertion** more time instead of raising it for the whole suite:

```js
await expect(this.street).not.toBeEmpty({ timeout: 15_000 });
```

And **keep tests away from features they aren't testing** where you can. If the site itself is broken at that moment (the lookup hangs), a failure is correct; a retry covers it, and the report marks it **flaky**. Note it as a known issue in the test plan.

**When the whole site is slow** (pages not loading in time, but only during full parallel runs), raise the assertion timeout for every check in `playwright.config.js`. It goes at the **top level**, beside `use`, not inside it:

```js
export default defineConfig({
  retries: 1,
  expect: { timeout: 10_000 },
  use: { /* … */ },
});
```

Tests don't get slower: each check continues as soon as it passes.

#### F7. Parallel tests on a shared site

Firefox and WebKit failed only when everything ran at once on a public site. Limit the workers in `playwright.config.js` (`workers: 2`), and keep in mind that parallel tests on the same account share **one** cart.

**"Fails in the full run, passes on its own"** usually means tests are getting in each other's way (a shared cart) or the site slowed down under load. Open the trace: a page still loading means slowness ([F6](#f6-one-slow-feature-a-longer-timeout-on-that-one-check)); a changed cart means shared data ([F5](#f5-dont-build-a-test-on-data-someone-else-controls)).

#### F8. A wait must prove something changed

After a filter (or a search), waiting for an item that was **already** visible proves nothing: it passes against the old list. Wait for something the action **changes**:

```js
await homePage.filters.brand("MightyCraft Hardware").check();
await expect(homePage.itemNames.filter({ hasText: "Combination Pliers" })).toBeHidden();   // ✅ another brand's: gone
await expect(homePage.itemNames.filter({ hasText: "Slip Joint Pliers" })).toBeVisible();   // the one you'll open
```

The same trap with forms: "the street isn't empty" passed **immediately** on checkout, because `customer2`'s saved address was already prefilled. The lookup hadn't answered yet. Wait for the lookup's own response instead ([P21](#p21-forms-that-fill-themselves)).

When a test **changes** a value, first check it starts as something else. Otherwise the final check passes even if nothing was saved:

```js
await expect(profilePage.phone).toHaveValue(user.phone);   // setup: the starting value
await profilePage.updatePhone("3456549876");
await page.reload();
await expect(profilePage.phone).toHaveValue("3456549876");   // really changed, really saved
```

#### F9. A long test runs out of time as a whole

**Symptom:** `Test timeout of 30000ms exceeded`, on a step that normally works.

Every test gets **30 seconds in total**, not per step. A long end-to-end test (register, search, cart, checkout, invoice) can run out on a slow day. Mark it as slow, which triples its limit:

```js
test("CK-07 End to end …", async ({ page }) => {
  test.slow();
  // …
});
```

Only for the long tests: short ones keep 30 seconds, so a stuck one still fails quickly. And don't "fix" a slow **confirm** click by retrying it: a second click could place a second order.

---

### Page Objects

#### O1. One class per page, and use the object for the page you're on

```js
await inventoryPage.openProduct(name);
await expect(inventoryPage.itemNames).toHaveText(name);   // ❌ works by coincidence, reads wrong
await expect(productPage.name).toHaveText(name);          // ✅
```

Don't create `new BasePage(page)` in tests. It exists only to be extended.

#### O2. Inherit; don't repeat

- `super(page)` already sets `this.page`, so don't set it again in the child.
- Shared parts go up a level: the header and menu in `BasePage`, product rows in `ProductListPage`.
- Pieces that appear on many pages (a menu, a footer) can be **components**: `this.menu = new SideMenu(page)`.

#### O3. What goes where

| Kind of thing | Where | Examples |
|---|---|---|
| how to **find and use** the page | page object | locators, `url`, `login()`, `addToCart()` |
| what the **right answer** is | `data/` (or the spec, if only one test uses it) | messages, products, users |
| what's **being tested** | spec | the steps and the `expect`s |

#### O4. One job per method

`fillUserInfo()` that also clicked Continue broke the tests that needed to fill without continuing. Keep it to: `fillUserInfo()` only fills, and `continueToOverview()` only clicks.

#### O5. A navigation method may check that it arrived

`loginAs`, `goToCheckout` and `openProduct` end with a URL check. That's setup, so it fails clearly at the right step. Everything else is checked in the tests, and each check lives in **one** place (not in both the method and the test).

`goto()` checks that you **arrived** (URL, page title), and that the page's data has **loaded** if you'll type into it (`expect(this.firstName).not.toBeEmpty()` on the profile, where the fields start empty). It doesn't check the **content**: `expect(this.cards.first()).toBeVisible()` in `FavoritesPage.goto()` would fail for every user with an empty list, which is a valid state tests need to check.

Likewise, don't keep page-wide locators for things that repeat (`page.getByTestId("delete")` when every card has one). Find them inside their card or row instead.

#### O6. A method that tests the thing vs. one that sets it up

`login(user, pass)` doesn't check the result, because the error tests need to fail on purpose. `loginAs(user)` checks success, because it's only setup.

#### O7. Page objects know *how*; tests and data decide *what*

`CheckoutPage` doesn't import `ADDRESS` or `PAYMENTS`. The test passes them in:

```js
await checkoutPage.fillAddress(ADDRESS);
await checkoutPage.fillPayment(PAYMENTS.creditCard);
```

Inside the method, use the **parameter** (`payment.method`), not the data file.

#### O8. One button, two jobs: one locator, two methods

Toolshop uses the same `finish` button for "check payment" and "confirm". Name the methods after what each click does, and let the first one wait for its result, so two quick clicks can't skip a step:

```js
async checkPayment() {
  await this.finishButton.click();
  await expect(this.paymentSuccessMsg).toBeVisible();
}
async confirmOrder() {
  await this.finishButton.click();
}
```

#### O9. Don't do the same step twice

`fillPayment()` already calls `choosePayment()`. Calling both in the test selects the method twice: harmless, but it's two places to change later. Read what a method already does before adding a step around it.

#### O10. Use the page object from `beforeEach`

If `beforeEach` creates `checkoutPage`, don't add `const checkoutPage = …` inside a test. It creates a second variable that hides the first one.

---

### Setup & Tooling

#### S1. Import paths: `./` vs. `../`

`./` = this file's folder. `../` = one folder up. Paths are relative to **the file doing the importing**.

```js
// tests/login.spec.js and pages/LoginPage.js both reach data/ the same way:
import { USERS } from "../data/users.js";
```

On Linux, **capitals matter**: `Pages/` ≠ `pages/`. Use lowercase folder names.

#### S4. `// @ts-check` warnings

- "implicitly has type any" → add JSDoc: `/** @param {string} name */`, `/** @type {import('@playwright/test').Locator} */`.
- No autocomplete in a class → type the constructor: `/** @param {import('@playwright/test').Page} page */`.
- Shortcut: **Ctrl+.** → "Infer parameter types from usage", or set `"noImplicitAny": false` in `jsconfig.json`.

#### S5. Rename through VS Code

**F2** renames a symbol everywhere. Renaming or moving a file in the Explorer offers to update imports. Editing names by hand leaves other files pointing at the old one.

#### S7. Optional fields: `Partial` and `@typedef`

**Symptom:** `Argument of type '{ city: string; }' is not assignable to parameter of type …` on a call like `fillAddress({ city: "" })`.

The JSDoc type says "a **complete** address". If the method skips missing fields, say so with `Partial` (every field optional):

```js
/** @param {Partial<typeof import('../data/addresses.js').ADDRESS>} address */
```

When **one** field is required and the rest are optional, `Partial` is too loose: `payment.method` becomes `string | undefined`. Use a `@typedef` with `[brackets]` for the optional fields:

```js
/**
 * @typedef {Object} Payment
 * @property {string} method           required
 * @property {string} [cardNumber]     optional
 * @property {string} [giftCardNumber] optional
 */
/** @param {import('../data/payments.js').Payment} payment */
```

**Make the typedef match reality.** A field that's always there (`newUser()` always sets `phone`) is **required**; a field that may be missing (`street`, filled by the lookup) gets `[brackets]`. If you mark an always-present field optional, the checker pushes you into `if (user.phone) await expect(…)`, and a check behind an `if` can be **skipped silently**.

**The checker doesn't follow a condition stored in a variable** (for properties of an object):

```js
const lookupReady = address.country && address.postalCode && address.houseNumber;
if (lookupReady) await this.houseNumber.fill(address.houseNumber);   // ❌ still "string | undefined"

if (address.country && address.postalCode && address.houseNumber) {
  await this.houseNumber.fill(address.houseNumber);                  // ✅ the checker sees the check
}
```

An `async` helper's return type is a `Promise`: `@returns {Promise<import('../data/users.js').User>}`, and the test needs `await` to get the value.

#### S8. Every project needs `jsconfig.json`

No autocomplete or auto-import in a new project usually means `jsconfig.json` is missing from the root. Copy it from your last project, and list the folders in `include` (`tests`, `pages`, `data`, `helpers`).

#### S9. One `/**` per JSDoc comment

A leftover `/**` from pasting (`/**` on two lines in a row) can stop VS Code from reading the `@param` below it, and you lose autocomplete for that parameter.

---

## Archive

Mastered, kept for reference.

#### J2. `let` in a constructor creates nothing on the object

```js
constructor() {
  let withdrawalsThisMonth = 0;    // ❌ disappears when the constructor ends
  this.withdrawalsThisMonth = 0;   // ✅ stored on the object
}
```

#### J5. Object shorthand only works when the variable has the right name

`{ name }` means `{ name: name }`. The **key** must be the option Playwright expects.

```js
for (const radioName of BROWSERS) {
  page.getByRole('radio', { radioName })          // ❌ unknown option, ignored → matches ALL radios
  page.getByRole('radio', { name: radioName })    // ✅
}
```

#### J6. A string is not a one-item array

```js
const list = names.length ? names : "Sauce Labs Backpack";    // ❌ ...list spreads into letters; .map doesn't exist
const list = names.length ? names : ["Sauce Labs Backpack"];  // ✅
```

#### J8. `.sort()` and `.reverse()` change the original array

```js
const sorted = actual.sort();             // ❌ sorts `actual` too, so comparing them always passes
const sorted = [...actual].sort();        // ✅ sort a copy

PRODUCTS.reverse();                       // ❌ flips the shared data for every later test
PRODUCTS.map((p) => p.name).reverse();    // ✅ .map already made a new array
```

Sorting numbers needs `(a, b) => a - b`. Without it, they sort as text, and `"9.99"` lands after `"49.99"`.

#### J11. Escaping is for regexes, not strings

```js
await page.goto("/inventory\.html");             // ❌ needless backslash in a string
await page.goto("/inventory.html");              // ✅
await expect(page).toHaveURL(/inventory\.html/); // ✅ in a regex, `.` means "any character", so escape it
```

Also escape `?` in a regex: `/inventory-item\.html\?id=/`.

#### J13. Printing a `$` before a value

```js
`Shipping: ${cost}`      // → "Shipping: 9.99"
`Shipping: $${cost}`     // ✅ → "Shipping: $9.99": the first $ is printed, ${…} inserts the value
```

For money you calculated, use `.toFixed(2)` (`29.99 + 9.99` = `39.980000000000004`). For numbers you compare, use `toBeCloseTo(value, 2)`.

#### P2. `.forEach` doesn't wait for `async` callbacks

```js
ENABLED.forEach(async (name) => { await page.getByLabel(name).check(); });   // ❌ waits for none
for (const name of ENABLED) { await page.getByLabel(name).check(); }         // ✅
```

It can even pass by luck, when a retrying `expect` comes after it. Always use `for…of`.

#### P12. `test.slow()` doesn't extend an `expect`

`test.slow()` triples the **test's** limit. An assertion still gives up after its own 5 seconds.

```js
await expect(page).toHaveURL(inventoryPage.url, { timeout: 15000 });   // ✅ more time for THIS check
```

#### P13. Save `page` before creating locators from it

```js
test.beforeEach(async ({ page: p }) => {
  shoppingCartLink = page.getByTestId("shopping-cart-link");   // ❌ uses the OLD/empty page
  page = p;

  page = p;                                                    // ✅ save first
  shoppingCartLink = page.getByTestId("shopping-cart-link");
});
```

A locator is tied to the page it was created from. With page objects, this problem disappears.

#### P17. New tabs: listen before you click

```js
const popupPromise = page.waitForEvent("popup");   // 1. start listening (no await)
await page.getByTestId("social-linkedin").click(); // 2. click
const newTab = await popupPromise;                 // 3. get the tab
```

For external sites (X, LinkedIn, saucelabs.com), checking `href` and `target="_blank"` is more reliable than loading them.

#### F1. A navigation interrupted by a redirect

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

#### S2. Folder and file mix-ups in VS Code

- `pages / LoginPage.js` on one line with an arrow means `LoginPage.js` is a **folder**. **New Folder** turns every part of `pages/LoginPage.js` into a folder; use **New File**.
- `Pages/Pages` means a folder nested inside one with the same name.
- Put only specs in `tests/`. `pages/` and `data/` sit beside it.
- Never import from a `.spec.js` file. Shared code goes in its own file.

#### S3. Exporting and importing

```js
module.exports = PASSWORD;            // ❌ the next line replaces it
module.exports = { PASSWORD, USERS }; // ✅ CommonJS: one object
export const PASSWORD = "secret_sauce";   // ✅ ES modules: export each, or `export { A, B }`
```

JSON files need: `import PRODUCTS from "./products.json" with { type: "json" };`. JSON can't hold functions, regexes or comments.

#### S6. Not mistakes, just Prettier

The comma after the last argument (`toHaveCount(\n products.length,\n)`) is Prettier's trailing comma. It's valid JavaScript. Set `"trailingComma": "es5"` in `.prettierrc` to stop it in function calls.
