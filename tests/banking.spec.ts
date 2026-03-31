import { expect, test } from "@playwright/test";
import { BankingAppPage } from "../pages/bankingAppPage";

test.describe("XYZ Bank customer flows", () => {
  test("customer can make a $100 deposit and see it in transactions", async ({ page }, testInfo) => {
    const app = new BankingAppPage(page);

    await app.goto();
    await app.loginAsCustomer("Harry Potter");
    await app.saveScreenshot(testInfo, "after-login");

    const startingBalance = await app.getBalance();

    await app.deposit("100");
    await expect(app.feedbackMessage.filter({ hasText: "Deposit Successful" })).toBeVisible();
    await expect.poll(() => app.getBalance()).toBe(startingBalance + 100);
    await app.waitForTransactionInStorage(100, "Credit");
    await app.saveScreenshot(testInfo, "after-deposit");

    await app.openTransactionsTab();
    if ((await app.transactionRow("100", "Credit").count()) === 0) {
      await app.reopenTransactionsTab();
    }
    await app.waitForTransactionRow("100", "Credit");
    await app.expectTransaction("100", "Credit");
    await app.saveScreenshot(testInfo, "transactions-view");
  });

  test("customer can withdraw money and see the balance and transaction update", async ({ page }, testInfo) => {
    const app = new BankingAppPage(page);

    await app.goto();
    await app.loginAsCustomer("Hermoine Granger");

    const startingBalance = await app.getBalance();
    await app.saveScreenshot(testInfo, "before-withdrawal");

    await app.withdraw("50");
    await expect(app.feedbackMessage.filter({ hasText: "Transaction successful" })).toBeVisible();
    await expect.poll(() => app.getBalance()).toBe(startingBalance - 50);
    await app.waitForTransactionInStorage(50, "Debit");
    await app.saveScreenshot(testInfo, "after-withdrawal");

    await app.openTransactionsTab();
    if ((await app.transactionRow("50", "Debit").count()) === 0) {
      await app.reopenTransactionsTab();
    }
    await app.waitForTransactionRow("50", "Debit");
    await app.expectTransaction("50", "Debit");
    await app.saveScreenshot(testInfo, "withdrawal-transactions-view");
  });

  test("deposit form rejects empty and non-numeric input", async ({ page }, testInfo) => {
    const app = new BankingAppPage(page);

    await app.goto();
    await app.loginAsCustomer("Harry Potter");

    const startingBalance = await app.getBalance();
    await app.openDepositTab();

    await app.activeForm.getByRole("button", { name: "Deposit" }).click();
    await expect(app.amountInput).toHaveJSProperty("validationMessage", "Please fill out this field.");
    await expect(app.feedbackMessage).toBeHidden();
    await expect(app.amountInput).toHaveValue("");

    await app.amountInput.pressSequentially("abc");
    await expect(app.amountInput).toHaveValue("");
    await app.activeForm.getByRole("button", { name: "Deposit" }).click();
    await expect(app.feedbackMessage).toBeHidden();
    await expect(await app.getBalance()).toBe(startingBalance);
    await app.saveScreenshot(testInfo, "invalid-deposit-state");
  });
});
