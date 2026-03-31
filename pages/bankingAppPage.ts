import { expect, type Locator, type Page, type TestInfo } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

export class BankingAppPage {
  readonly page: Page;
  readonly activeForm: Locator;
  readonly amountInput: Locator;
  readonly feedbackMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.activeForm = page.locator("form:visible");
    this.amountInput = page.locator('form:visible input[ng-model="amount"]');
    this.feedbackMessage = page.locator(".error");
  }

  async goto(): Promise<void> {
    await this.page.goto("https://www.globalsqa.com/angularJs-protractor/BankingProject/#/login");
  }

  async loginAsCustomer(customerName: string): Promise<void> {
    await this.page.getByRole("button", { name: "Customer Login" }).click();
    await this.page.locator("#userSelect").selectOption({ label: customerName });
    await this.page.getByRole("button", { name: "Login" }).click();
    await expect(this.page.getByText(`Welcome ${customerName}`)).toBeVisible();
  }

  async openDepositTab(): Promise<void> {
    await this.page.getByRole("button", { name: "Deposit" }).click();
    await expect(this.amountInput).toBeVisible();
  }

  async openTransactionsTab(): Promise<void> {
    await this.page.getByRole("button", { name: "Transactions" }).click();
    await expect(this.page.getByRole("button", { name: "Back" })).toBeVisible();
  }

  async reopenTransactionsTab(): Promise<void> {
    await this.page.getByRole("button", { name: "Back" }).click();
    await expect(this.page.getByRole("button", { name: "Deposit" })).toBeVisible();
    await this.openTransactionsTab();
  }

  async openWithdrawlTab(): Promise<void> {
    await this.page.getByRole("button", { name: "Withdrawl" }).click();
    await expect(this.amountInput).toBeVisible();
  }

  async deposit(amount: string): Promise<void> {
    await this.openDepositTab();
    await this.amountInput.click();
    await this.amountInput.fill(amount);
    await expect(this.amountInput).toHaveValue(amount);
    await this.activeForm.getByRole("button", { name: "Deposit" }).click();
  }

  async withdraw(amount: string): Promise<void> {
    await this.openWithdrawlTab();
    await this.amountInput.click();
    await this.amountInput.fill(amount);
    await expect(this.amountInput).toHaveValue(amount);
    await this.activeForm.getByRole("button", { name: "Withdraw" }).click();
  }

  async getBalance(): Promise<number> {
    const accountSummary = await this.page.locator(".center").first().textContent();
    const match = accountSummary?.match(/Balance\s*:\s*(\d+)/);

    if (!match) {
      throw new Error(`Unable to parse balance from summary: ${accountSummary}`);
    }

    return Number(match[1]);
  }

  transactionRow(amount: string, type: "Credit" | "Debit"): Locator {
    return this.page.locator("table tbody tr").filter({
      has: this.page.locator("td", { hasText: amount })
    }).filter({
      has: this.page.locator("td", { hasText: type })
    });
  }

  async expectTransaction(amount: string, type: "Credit" | "Debit"): Promise<void> {
    const row = this.transactionRow(amount, type).first();
    await expect.poll(async () => this.transactionRow(amount, type).count()).toBeGreaterThan(0);
    await expect(row).toBeVisible();
    await expect(row).toContainText(amount);
    await expect(row).toContainText(type);
  }

  async waitForTransactionInStorage(amount: number, type: "Credit" | "Debit"): Promise<void> {
    await expect.poll(async () => this.page.evaluate(
      ({ expectedAmount, expectedType }) => {
        const currentUser = window.localStorage.getItem("CurrentUser");
        const currentAccount = window.localStorage.getItem("CurrentAccount");
        const transactions = window.localStorage.getItem("Transaction");

        if (!currentUser || !currentAccount || !transactions) {
          return false;
        }

        const user = JSON.parse(currentUser);
        const account = JSON.parse(currentAccount);
        const txByUser = JSON.parse(transactions);
        const accountTransactions = txByUser?.[user.id]?.[account.accountNo] ?? [];

        return accountTransactions.some((transaction: { amount: number; type: string }) =>
          Number(transaction.amount) === expectedAmount && transaction.type === expectedType
        );
      },
      { expectedAmount: amount, expectedType: type }
    ), {
      timeout: 15000,
      intervals: [250, 500, 1000]
    }).toBe(true);
  }

  async waitForTransactionRow(amount: string, type: "Credit" | "Debit"): Promise<void> {
    await expect.poll(async () => this.transactionRow(amount, type).count(), {
      timeout: 15000,
      intervals: [250, 500, 1000]
    }).toBeGreaterThan(0);
  }

  async saveScreenshot(testInfo: TestInfo, name: string): Promise<void> {
    const safeTitle = testInfo.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const directory = path.join(testInfo.config.rootDir, "screenshots", safeTitle);

    await mkdir(directory, { recursive: true });
    await this.page.screenshot({
      path: path.join(directory, `${name}.png`),
      fullPage: true
    });
  }
}
