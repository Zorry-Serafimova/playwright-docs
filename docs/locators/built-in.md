# Playwright Built-in Locators

- Common Playwright locators, each with an example HTML
- For complete reference: <https://playwright.dev/docs/locators>

## 1. getByRole()

First choice for almost everything
Use for: anything interactive or structural, such as buttons, links, inputs, headings, dialogs, tabs, menus and tables.

```html
<button>Save</button>
<a href="/users">Users</a>
<h2>Billing</h2>
<input type="checkbox" aria-label="Accept terms" />
<nav aria-label="Main">…</nav>
<div role="dialog" aria-labelledby="t"><h2 id="t">Invite user</h2></div>
```

```js
page.getByRole("button", { name: "Save" });
page.getByRole("link", { name: "Users" });
page.getByRole("heading", { name: "Billing", level: 2 });
page.getByRole("checkbox", { name: "Accept terms" });
page.getByRole("navigation", { name: "Main" });
page.getByRole("dialog", { name: "Invite user" });
```

Common built-in roles

| HTML                                | Role                                    |
| :---------------------------------- | :-------------------------------------- |
| `<button>`, `<input type="submit">` | `button`                                |
| `<a href>` (needs `href`)           | `link`                                  |
| `<h1>`–`<h6>`                       | `heading` (use `level`)                 |
| `<input type="text">`, `<textarea>` | `textbox`                               |
| `<input type="search">`             | `searchbox`                             |
| `<input type="checkbox">` / `radio` | `checkbox` / `radio`                    |
| `<select>`                          | `combobox` (or `listbox` if `multiple`) |
| `<option>`                          | `option`                                |
| `<table>`, `<tr>`, `<td>`, `<th>`   | `table`, `row`, `cell`, `columnheader`  |
| `<ul>` / `<ol>`, `<li>`             | `list`, `listitem`                      |
| `<img alt="...">`                   | `img`                                   |
| `<nav>`, `<main>`, `<dialog>`       | `navigation`, `main`, `dialog`          |

- Where the name comes from: the visible text, `aria-label`, `aria-labelledby`, a `<label>` linked to the element or `alt` of images.
- `exact: true` -> by default the name match is case-insensitive substring, "Save" will also match on "Save draft"
- `level` -> the heading level
- `checked`, `pressed`, `expanded`, `selected`, `disabled` -> match on state, e.g. `getByRole('tab', { selected: true })`

## 2. getByLabel()

Use for: inputs, selects and textareas that have a label. It reads more naturally than `getByRole('textbox', { name })` in forms, and it's the clean way to reach password fields, which have no textbox role.

```html
<label for="email">Email address</label>
<input id="email" type="email" />

<label>Password <input type="password" /></label>

<input aria-label="Phone number" />
```

```js
page.getByLabel("Email address");
page.getByLabel("Password");
page.getByLabel("Phone number");
```

## 3. getByPlaceholder()

Use for: inputs where the placeholder is the only text describing them. Treat this as a sign the field is missing a proper label, and ask the developers to add one.

```html
<input type="text" placeholder="Search products…" />
```

```js
page.getByPlaceholder("Search products…");
```

## 4. getByText()

Use for: messages, toasts, paragraphs, labels and empty states.
Don't use for: buttons and links. Use `getByRole` for those, because it also checks that the element really is clickable.

```html
<p>Your changes have been saved.</p>
<div class="toast">3 users invited</div>
<span>Total: $42.00</span>
```

```js
page.getByText("Your changes have been saved.");
page.getByText("3 users invited");
page.getByText(/Total: \$\d+\.\d{2}/); // regex for values that change
```

- The match is a case-insensitive substring and ignores extra whitespace. Use `{ exact: true }` for an exact match.
- It returns the smallest element containing the text.

## 5. getByAltText()

Use for: images and image buttons with meaningful alt text. `getByRole('img', { name: 'Acme logo' })` also works.

```html
<img src="logo.png" alt="Acme logo" />
<input type="image" src="go.png" alt="Search" />
```

```js
page.getByAltText("Acme logo");
```

## 6. getByTitle()

Use for: icons and badges whose only description is a `title` tooltip.

```html
<span title="Issues count">25</span> <button title="Close"><svg>…</svg></button>
```

```js
page.getByTitle("Issues count");
```

## 7. getByTestId()

Use for: elements with no role, label or stable text, such as canvases, drag handles, or ambiguous layout wrappers. These tests don't check accessibility and stay green even if the visible UI breaks, so use them sparingly.

```html
<canvas data-testid="revenue-chart"></canvas>
<div data-testid="drag-handle"></div>
```

```js
page.getByTestId("revenue-chart");
```

- It reads `data-testid` by default. To use a different attribute, set `testIdAttribute` under `use` in `playwright.config.js`.

## 8. locator() with CSS or XPath: avoid

Only use for: third-party widgets that give you nothing better. Keep these inside one component object with a comment explaining why.

```html
<div class="card card--active mt-3">…</div>
```

```js
page.locator(".card--active"); // breaks when styling changes
page.locator("//div[3]/span[2]"); // breaks when the DOM structure changes
```
