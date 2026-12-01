# Narrowing and scoping

## 1. Chaining (scoping): search inside a parent element.

```html
<section aria-label="Billing"><button>Edit</button></section>
<section aria-label="Profile"><button>Edit</button></section>
```

```js
page
  .getByRole("region", { name: "Billing" })
  .getByRole("button", { name: "Edit" });
```

## 2. .filter(): pick a repeated item by its content.

```html
<tr>
  <td>ada@example.com</td>
  <td><button>Delete</button></td>
</tr>
<tr>
  <td>bob@example.com</td>
  <td><button>Delete</button></td>
</tr>
```

```js
page
  .getByRole("row")
  .filter({ hasText: "ada@example.com" })
  .getByRole("button", { name: "Delete" });

// Exact cell match with `has`:
page
  .getByRole("row")
  .filter({
    has: page.getByRole("cell", { name: "ada@example.com", exact: true }),
  });

// Exclude rows: hasNotText / hasNot
page.getByRole("listitem").filter({ hasNotText: "Archived" });
```

## 3. .and() / .or(): combine conditions, or allow either of two elements.

```js
page.getByRole("button").and(page.getByTitle("Subscribe"));
page
  .getByRole("button", { name: "New" })
  .or(page.getByText("Confirm security settings"));
```

## 4. .first() / .last() / .nth(): pick by position. Only use these after .filter(), and only when order is what you're testing, such as sort order.

```js
page.getByRole("row").filter({ hasText: "Pending" }).first();
```

## 5. frameLocator(): reach into an iframe.

```html
<iframe title="Payment form" src="…"></iframe>
```

```js
page.frameLocator('iframe[title="Payment form"]').getByLabel("Card number");
```

## Which one to use

| You're targeting… | Use |
| Button, link, tab, menu item, checkbox, heading, dialog, table, row | getByRole + name |
| Form field with a label | getByLabel |
| Input with only a placeholder | getByPlaceholder |
| A message, toast or paragraph | getByText |
| An image | getByAltText |
| An icon with only a tooltip | getByTitle |
| One of many repeated items (row, card) | Role locator + .filter({ hasText / has }) |
| Something inside a section, dialog or iframe | Chain from the parent, or use frameLocator |
| Nothing above works | getByTestId |
| Never, unless forced | CSS classes, XPath, .nth() on its own |

:::tip
When you're not sure, run npx playwright codegen or use the "Pick locator" tool in the Playwright test UI. They usually suggest a role-based locator first, but check that the suggested name is stable before you rely on it.
:::
