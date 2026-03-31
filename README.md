# QA Take-Home Test

This project uses Playwright with TypeScript to automate the requested flow for the demo banking application.

Included coverage:

- Deposit flow for `Harry Potter`
- Withdrawal flow with balance and transaction validation
- Negative deposit validation for empty and non-numeric input
- Screenshots saved under `tests/screenshots/`
- Page Object Model for reusable selectors and actions

## Setup

Install dependencies:

```bash
npm install
```

Install the Playwright browser binaries:

```bash
npx playwright install chromium
```

## Run the test

Headless:

```bash
npm test
```

Headed:

```bash
npm run test:headed
```

Playwright UI mode:

```bash
npx playwright test --ui
```

Generated screenshots are saved in [`tests/screenshots/`](/Users/ihsanihamidah/Documents/Playground/tests/screenshots) after the tests run.

## Notes

- The reusable page object lives in [`pages/bankingAppPage.ts`](/Users/ihsanihamidah/Documents/Playground/pages/bankingAppPage.ts).
- Deposit and withdrawal tests validate both balance changes and transaction history entries.
- The negative test verifies that browser validation prevents empty input submission and rejects non-numeric characters in the amount field.
