# Built-in Locators

Playwright recommends using user-facing attributes over CSS or XPath.

## Common Examples

```js
// Locate by ARIA role (Preferred)
await page.getByRole('button', { name: 'Submit' }).click();

// Locate by visible text
await page.getByText('Welcome back').isVisible();

// Locate by test ID
await page.getByTestId('user-profile-card').click();
```

::: tip Best Practice
Avoid chaining complex CSS selectors. Use `.filter()` to narrow down results instead.
:::
