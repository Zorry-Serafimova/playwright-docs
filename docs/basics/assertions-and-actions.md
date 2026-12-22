---
outline: [2, 3]
---

# Assertions & Actions

How to interact with elements (**actions**) and check the result (**assertions**), grouped by the kind of element you're working with.

::: tip How to use this page
- New to assertions? Read **Part 1** first.
- Need to work with a specific element? Jump to it in **Part 2**.
- Just need the method name? Use the cheat sheets in **Parts 3 and 4**.
:::

::: info About the examples
To keep them short, examples call `page.getByRole(...)` directly. In your project, those locators belong in Page Objects. See [POM rules](../pom/claude-codepom.md).
:::

## Part 1: Assertion basics

### What is an assertion?

An assertion is the **check** in your test: the line that decides whether it passes or fails.

```js
await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
//    ^^^^^^ ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^  ^^^^^^^^^^^
//    check  what you're checking (a locator)                     what should be true
```

Every assertion has three parts:

1. **`expect(...)`**: what you're checking, usually a locator.
2. **The matcher**: what should be true, like `toBeVisible()` or `toHaveText("Saved")`.
3. **`await`** in front: required, because Playwright waits for it.

### Assertions wait for you

Playwright's element assertions **retry automatically**. If the element isn't visible yet, Playwright keeps checking until it is, or until 5 seconds pass. Then the test fails.

That means you almost never need manual waits:

```js
await page.getByRole("button", { name: "Save" }).click();

// Keeps checking for up to 5 seconds while the message appears
await expect(page.getByText("Changes saved")).toBeVisible();
```

These are called **web-first assertions**.

::: warning Always `await` an assertion
Without `await`, the test moves on before the check finishes, and it can pass even when the check fails.
:::

### Checking the opposite with `.not`

Put `.not` before the matcher to check that something is **not** true:

```js
await expect(page.getByRole("alert")).not.toBeVisible();
await expect(page.getByRole("checkbox", { name: "Remember me" })).not.toBeChecked();
```

`.not` also retries. It waits until the element is gone or unchecked.

### Actions wait too

Actions like `click()` and `fill()` also wait automatically. Before clicking, Playwright waits until the element is visible, enabled, and not covered by something else.

So you **don't** need to check visibility before clicking:

```js
// Not needed:
await expect(saveButton).toBeVisible();
await saveButton.click();

// Enough on its own:
await saveButton.click();
```

## Part 2: Common elements

Each section shows the HTML, the locator, what you can **do** with it, and what you can **check**.

### Buttons

```html
<button>Save</button>
<button disabled>Delete</button>
```

```js
const saveButton = page.getByRole("button", { name: "Save" });
```

**Actions**

```js
await saveButton.click();
await saveButton.dblclick();
await saveButton.hover();
await saveButton.click({ button: "right" }); // right-click
```

**Assertions**

```js
await expect(saveButton).toBeVisible();
await expect(saveButton).toBeEnabled();
await expect(page.getByRole("button", { name: "Delete" })).toBeDisabled();
await expect(saveButton).toHaveText("Save");
```

### Links

```html
<a href="/users">Users</a>
```

```js
const usersLink = page.getByRole("link", { name: "Users" });
```

**Actions**

```js
await usersLink.click();
```

**Assertions**

```js
await expect(usersLink).toHaveAttribute("href", "/users");

// After clicking, check where you ended up
await expect(page).toHaveURL(/\/users/);
```

::: tip
`/\/users/` is a regular expression. It means "the URL contains `/users`", so it still passes if the full URL is `https://example.com/users?page=1`.
:::

### Text inputs

```html
<label for="email">Email</label>
<input id="email" type="email" />
```

```js
const emailInput = page.getByLabel("Email");
```

**Actions**

```js
await emailInput.fill("ada@example.com");  // replaces what's there
await emailInput.clear();                  // empties it
await emailInput.press("Enter");           // presses a key
await emailInput.pressSequentially("ada"); // types one key at a time
```

**Assertions**

```js
await expect(emailInput).toHaveValue("ada@example.com");
await expect(emailInput).toBeEmpty();
await expect(emailInput).toBeEditable();
await expect(emailInput).toBeFocused();
await expect(emailInput).toHaveAttribute("type", "email");
```

::: tip `fill()` vs `pressSequentially()`
Use `fill()` almost always. It's faster and more reliable. Use `pressSequentially()` only when the page reacts to each key, like a search box that shows suggestions as you type.
:::

::: warning Use `toHaveValue`, not `toHaveText`, for inputs
What you type into an input is its **value**, not its text. `toHaveText()` on an input won't see it.
:::

### Checkboxes and radio buttons

```html
<label><input type="checkbox" /> Remember me</label>
<label><input type="radio" name="plan" /> Monthly</label>
```

```js
const rememberMe = page.getByRole("checkbox", { name: "Remember me" });
const monthly = page.getByRole("radio", { name: "Monthly" });
```

**Actions**

```js
await rememberMe.check();
await rememberMe.uncheck();
await rememberMe.setChecked(true); // check or uncheck from a variable
await monthly.check();
```

**Assertions**

```js
await expect(rememberMe).toBeChecked();
await expect(rememberMe).not.toBeChecked();
await expect(monthly).toBeChecked();
```

::: tip Use `check()` instead of `click()`
`click()` flips the box, so if it's already checked, it unchecks it. `check()` always ends up checked, and fails if it can't.
:::

### Dropdowns (`select`)

```html
<label for="country">Country</label>
<select id="country">
  <option value="us">United States</option>
  <option value="ca">Canada</option>
</select>
```

```js
const country = page.getByLabel("Country");
```

**Actions**

```js
await country.selectOption("ca");                 // by value
await country.selectOption({ label: "Canada" });  // by visible text
await country.selectOption(["us", "ca"]);         // several (multi-select only)
```

**Assertions**

```js
await expect(country).toHaveValue("ca");
await expect(country).toHaveValues(["us", "ca"]); // multi-select only
await expect(country.getByRole("option")).toHaveCount(2);
```

::: info Custom dropdowns
Many sites build dropdowns from `div`s instead of a real `select`. `selectOption()` doesn't work on those. Click to open it, then click the option:

```js
await page.getByRole("combobox", { name: "Country" }).click();
await page.getByRole("option", { name: "Canada" }).click();
```
:::

### Text, messages, and headings

```html
<h1>Dashboard</h1>
<p role="alert">Your changes have been saved.</p>
```

```js
const heading = page.getByRole("heading", { name: "Dashboard" });
const alert = page.getByRole("alert");
```

**Assertions**

```js
await expect(heading).toBeVisible();
await expect(alert).toHaveText("Your changes have been saved."); // whole text
await expect(alert).toContainText("saved");                       // part of it
await expect(alert).toHaveText(/saved/i);                         // regex, any case
```

::: tip `toHaveText` vs `toContainText`
- `toHaveText("Saved")` passes only if the text is exactly "Saved" (ignoring extra spaces).
- `toContainText("Saved")` passes if "Saved" appears anywhere in it.
:::

### Lists and tables

```html
<ul>
  <li>Apple</li>
  <li>Banana</li>
  <li>Cherry</li>
</ul>
```

```js
const items = page.getByRole("listitem");
```

**Actions**

```js
await items.filter({ hasText: "Banana" }).click();
```

**Assertions**

```js
await expect(items).toHaveCount(3);
await expect(items).toHaveText(["Apple", "Banana", "Cherry"]); // all, in order
await expect(items.first()).toHaveText("Apple");
```

For tables, the same ideas work with rows:

```js
const rows = page.getByRole("row");

await expect(rows).toHaveCount(5); // includes the header row
await expect(rows.filter({ hasText: "ada@example.com" })).toBeVisible();
```

### Images

```html
<img src="/logo.png" alt="Acme logo" />
```

```js
const logo = page.getByAltText("Acme logo");
// or: page.getByRole("img", { name: "Acme logo" })
```

**Assertions**

```js
await expect(logo).toBeVisible();
await expect(logo).toHaveAttribute("src", /logo\.png/);
```

### File uploads

```html
<label for="avatar">Profile picture</label>
<input id="avatar" type="file" />
```

```js
const upload = page.getByLabel("Profile picture");
```

**Actions**

```js
await upload.setInputFiles("tests/files/avatar.png"); // one file
await upload.setInputFiles([]);                      // remove it
```

**Assertions**

```js
await expect(page.getByText("avatar.png")).toBeVisible();
```

### Dialogs and pop-ups

```html
<div role="dialog" aria-label="Delete user">
  <p>Are you sure?</p>
  <button>Confirm</button>
</div>
```

```js
const dialog = page.getByRole("dialog", { name: "Delete user" });
```

**Actions**

```js
await dialog.getByRole("button", { name: "Confirm" }).click();
await page.keyboard.press("Escape"); // close it
```

**Assertions**

```js
await expect(dialog).toBeVisible();
await expect(dialog).toContainText("Are you sure?");
await expect(dialog).toBeHidden(); // after closing
```

### The whole page

These check the page itself, so pass `page` instead of a locator.

```js
await expect(page).toHaveURL("https://example.com/dashboard"); // exact
await expect(page).toHaveURL(/\/dashboard/);                   // contains
await expect(page).toHaveTitle("Dashboard | Acme");
await expect(page).toHaveTitle(/Dashboard/);
```

## Part 3: Assertion cheat sheet

All of these retry automatically. Remember the `await`.

### Is it there? What state is it in?

| Assertion | Passes when the element… |
| :--- | :--- |
| `toBeVisible()` | can be seen |
| `toBeHidden()` | can't be seen, or doesn't exist |
| `toBeAttached()` | exists in the page, even if hidden |
| `toBeInViewport()` | is on screen without scrolling |
| `toBeEnabled()` | can be used |
| `toBeDisabled()` | is greyed out |
| `toBeEditable()` | can be typed into |
| `toBeChecked()` | is a checked checkbox or radio |
| `toBeFocused()` | has keyboard focus |
| `toBeEmpty()` | has no text, or an input has no value |

### What does it say?

| Assertion | Checks |
| :--- | :--- |
| `toHaveText("…")` | the exact text |
| `toContainText("…")` | part of the text |
| `toHaveValue("…")` | an input's or dropdown's value |
| `toHaveValues([…])` | a multi-select's selected values |
| `toHaveAccessibleName("…")` | the name a screen reader announces |

### What does it look like underneath?

| Assertion | Checks |
| :--- | :--- |
| `toHaveAttribute("name", "value")` | an HTML attribute, like `href` or `src` |
| `toHaveClass(/active/)` | its CSS classes |
| `toHaveId("…")` | its `id` |
| `toHaveCSS("color", "rgb(255, 0, 0)")` | a computed style |

### How many?

| Assertion | Checks |
| :--- | :--- |
| `toHaveCount(3)` | how many elements the locator matches |
| `toHaveText(["A", "B"])` | the text of every match, in order |

### The page

| Assertion | Checks |
| :--- | :--- |
| `expect(page).toHaveURL(…)` | the current URL |
| `expect(page).toHaveTitle(…)` | the browser tab title |

## Part 4: Actions cheat sheet

All of these wait automatically for the element to be ready.

| Action | What it does | Use on |
| :--- | :--- | :--- |
| `click()` | Clicks | Buttons, links, anything clickable |
| `dblclick()` | Double-clicks | Editable cells, files |
| `hover()` | Moves the mouse over it | Menus, tooltips |
| `fill("text")` | Replaces the value | Text inputs, textareas |
| `clear()` | Empties the value | Text inputs |
| `pressSequentially("text")` | Types one key at a time | Search-as-you-type boxes |
| `press("Enter")` | Presses one key or shortcut | Inputs, anything focused |
| `check()` / `uncheck()` | Checks or unchecks | Checkboxes, radio buttons |
| `selectOption("value")` | Picks an option | Real `select` dropdowns |
| `setInputFiles("path")` | Chooses a file | `input type="file"` |
| `focus()` | Gives it keyboard focus | Inputs |
| `dragTo(target)` | Drags it onto another element | Drag-and-drop |
| `scrollIntoViewIfNeeded()` | Scrolls to it | Long pages, lazy-loaded content |

Keyboard shortcuts use `+`:

```js
await page.getByLabel("Notes").press("Control+A");
await page.keyboard.press("Escape");
```

## Part 5: Useful extras

### Change how long to wait

The default is 5 seconds. For a slow step, give that one assertion longer:

```js
await expect(page.getByText("Report ready")).toBeVisible({ timeout: 15_000 });
```

::: tip
`15_000` is just `15000`. The underscore makes big numbers easier to read.
:::

### Add a custom failure message

```js
await expect(
  page.getByRole("button", { name: "Checkout" }),
  "Checkout button should appear once the cart has items",
).toBeVisible();
```

The message shows in the test report when it fails, so you know why the check mattered.

### Keep going after a failure (soft assertions)

Normally the first failed assertion stops the test. `expect.soft` records the failure and keeps going, so you see every problem at once:

```js
await expect.soft(page.getByLabel("First name")).toHaveValue("Ada");
await expect.soft(page.getByLabel("Last name")).toHaveValue("Lovelace");
await expect.soft(page.getByLabel("Email")).toHaveValue("ada@example.com");
```

The test is still marked as failed at the end.

### Plain values (no retry)

For ordinary values like numbers, strings, and arrays, use the regular matchers. These **don't** retry and don't need `await`:

```js
const total = 3 + 4;

expect(total).toBe(7);
expect("hello world").toContain("world");
expect([1, 2, 3]).toHaveLength(3);
expect({ name: "Ada" }).toEqual({ name: "Ada" });
```

## Part 6: Common mistakes

### Mistake 1: Forgetting `await`

::: code-group

```js [❌ Wrong]
expect(page.getByText("Saved")).toBeVisible();
```

```js [✅ Right]
await expect(page.getByText("Saved")).toBeVisible();
```

:::

**Why:** without `await`, the test doesn't wait for the check and may pass even when "Saved" never appears.

### Mistake 2: Reading the value yourself

::: code-group

```js [❌ Wrong]
const text = await page.getByRole("alert").textContent();
expect(text).toBe("Saved");
```

```js [✅ Right]
await expect(page.getByRole("alert")).toHaveText("Saved");
```

:::

**Why:** the wrong version reads the text **once**. If the message hasn't appeared yet, the test fails. The right version keeps checking until it matches.

The same goes for counting:

::: code-group

```js [❌ Wrong]
expect(await page.getByRole("row").count()).toBe(5);
```

```js [✅ Right]
await expect(page.getByRole("row")).toHaveCount(5);
```

:::

### Mistake 3: Waiting a fixed time

::: code-group

```js [❌ Wrong]
await page.waitForTimeout(3000);
await expect(page.getByText("Saved")).toBeVisible();
```

```js [✅ Right]
await expect(page.getByText("Saved")).toBeVisible();
```

:::

**Why:** the assertion already waits. The fixed wait makes the test slower every time, and still fails if the page takes 3.1 seconds.

### Mistake 4: `toHaveText` on an input

::: code-group

```js [❌ Wrong]
await expect(page.getByLabel("Email")).toHaveText("ada@example.com");
```

```js [✅ Right]
await expect(page.getByLabel("Email")).toHaveValue("ada@example.com");
```

:::

**Why:** typed text is the input's value, not its text content.

### Mistake 5: `click()` on a checkbox

::: code-group

```js [❌ Wrong]
await page.getByRole("checkbox", { name: "Remember me" }).click();
```

```js [✅ Right]
await page.getByRole("checkbox", { name: "Remember me" }).check();
```

:::

**Why:** if the box was already checked, `click()` unchecks it. `check()` always leaves it checked.

### Mistake 6: Exact text when only part matters

::: code-group

```js [❌ Wrong]
await expect(page.getByRole("alert")).toHaveText("3 users invited at 4:52 PM");
```

```js [✅ Right]
await expect(page.getByRole("alert")).toContainText("3 users invited");
```

:::

**Why:** the time changes on every run. Check only the part that should stay the same, or use a regex like `/3 users invited/`.

For more, see [Common Mistakes](../mistakes/playwright-cheatsheet.md).

## Checklist

- [ ] Every `expect` on a locator or page has `await` in front.
- [ ] Assertions use `toHaveText`, `toHaveValue`, or `toHaveCount`, not values read with `textContent()` or `count()`.
- [ ] No `waitForTimeout()` before an assertion.
- [ ] Inputs are checked with `toHaveValue`.
- [ ] Checkboxes use `check()` / `uncheck()`, not `click()`.
- [ ] Text that changes, like times and IDs, is checked with `toContainText` or a regex.
