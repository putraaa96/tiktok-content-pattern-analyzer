import { test, expect } from "@playwright/test";
import type { ConsoleMessage, Page } from "@playwright/test";

const sidebarPages = [
  { href: "/", label: "Dashboard" },
  { href: "/analyze", label: "Analisis Baru" },
  { href: "/bulk", label: "Bulk URL" },
  { href: "/library", label: "Library" },
  { href: "/collections", label: "Collection" },
  { href: "/compare", label: "Perbandingan" },
  { href: "/patterns", label: "Pattern" },
  { href: "/frameworks", label: "Framework" },
  { href: "/assets", label: "Library Aset" },
  { href: "/replication", label: "Replication" },
  { href: "/settings", label: "Pengaturan" }
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectPageErrors(page: Page): { consoleErrors: string[]; pageErrors: string[] } {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });
  return { consoleErrors, pageErrors };
}

for (const { href, label } of sidebarPages) {
  test(`sidebar navigation: ${label} (${href})`, async ({ page }) => {
    const { consoleErrors, pageErrors } = collectPageErrors(page);

    await page.goto("/");
    const link = page.getByRole("link", { name: label, exact: true });
    await expect(link).toBeVisible();
    await link.click();

    await expect(page).toHaveURL(new RegExp(`${escapeRegExp(href)}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
}

test("assets tabs: Talent dan Produk dapat dipilih", async ({ page }) => {
  const { consoleErrors, pageErrors } = collectPageErrors(page);

  await page.goto("/assets");
  const talent = page.getByRole("tab", { name: /Talent/ });
  const product = page.getByRole("tab", { name: /Produk/ });

  await expect(talent).toHaveAttribute("aria-selected", "true");
  await product.click();
  await expect(page).toHaveURL(/\/assets\?kind=product$/);
  await expect(product).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

const readOnlyButtons = [
  { href: "/analyze", name: /Mulai Quick Scan/i },
  { href: "/bulk", name: /Validasi dan Simpan URL/i },
  { href: "/collections", name: /^Buat$/i },
  { href: "/patterns", name: /Refresh Pattern/i },
  { href: "/frameworks", name: /Upload PDF\/TXT\/MD/i },
  { href: "/assets", name: /Simpan talent/i },
  { href: "/replication", name: /Buat project/i }
] as const;

for (const { href, name } of readOnlyButtons) {
  test(`read-only button assertion: ${name} (${href})`, async ({ page }) => {
    await page.goto(href);
    const button = page.getByRole("button", { name });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("type", /^(button|submit)$/);
    await expect(button).toBeEnabled();
  });
}
