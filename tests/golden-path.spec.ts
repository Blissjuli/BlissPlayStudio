import { expect, test } from "@playwright/test";

/**
 * The 90-second demo, end to end, at 1440 px and 360 px.
 * No login, no API keys, no database: everything happens in the browser.
 */
test("golden path: seeded demo → edit → theme → Doctor → export → share → remix", async ({
  page,
  context,
}) => {
  // Narrow screens collapse the inspector into a mobile tab.
  const pane = async (label: string) => {
    const tab = page.getByRole("tab", { name: label });
    if (await tab.isVisible()) await tab.click();
  };

  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(String(error)));

  // 1. Open the no-setup demo and check the reset control.
  await page.goto("/demo");
  await expect(page).toHaveURL(/\/builder\/demo-login/);
  const canvas = page.locator(".wb-canvas-page");
  await expect(canvas.locator("[data-node-id]").first()).toBeVisible();
  await expect(page.getByTestId("reset-demo")).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, "no horizontal overflow").toBeLessThanOrEqual(0);

  // 2. Block → code → block highlighting.
  const heading = canvas.locator("h1, h2, h3").first();
  const nodeId = await heading.getAttribute("data-node-id");
  expect(nodeId).toBeTruthy();
  await heading.click();
  await expect(canvas.locator(`[data-node-id="${nodeId}"]`)).toHaveClass(/wb-selected/);

  await pane("Settings");
  await page.getByTestId("inspector-tab-code").click();
  const selectedLine = page.locator(".wb-code-line.is-selected").first();
  await expect(selectedLine).toBeVisible();
  await expect(selectedLine).toHaveAttribute("data-owner", nodeId!);
  await page.locator(".wb-code-line.is-linked").first().hover();
  await expect(canvas.locator(".wb-node.wb-hovered").first()).toHaveClass(/wb-hovered/);

  // 3. Live text editing and page-wide theming.
  await page.getByTestId("inspector-tab-style").click();
  const textField = page.locator(".wb-inspector .wb-section .input").first();
  await textField.fill("Golden path heading");
  await pane("Canvas");
  await expect(heading).toContainText("Golden path heading");

  await pane("Settings");
  await page.getByTestId("inspector-tab-theme").click();
  await page.getByTestId("theme-paper").click();
  await expect(canvas).toHaveCSS("background-color", "rgb(247, 244, 236)");

  // 4. Page Doctor finds a real issue and Fix it raises the score.
  await page.getByTestId("open-doctor").click();
  await expect(page.getByTestId("page-doctor")).toBeVisible();
  const readScore = async () =>
    Number.parseInt((await page.getByTestId("doctor-score").innerText()).trim(), 10);
  const before = await readScore();
  expect(before, "the seeded page has a genuine issue").toBeLessThan(100);
  await page.getByTestId("doctor-fix").first().click();
  await expect.poll(readScore).toBeGreaterThan(before);

  // 5. Export: ZIP, folder and editable project are all real actions.
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("page-doctor")).toBeHidden();
  await page.getByTestId("open-export").click();
  const modal = page.getByTestId("export-modal");
  await expect(modal).toBeVisible();
  await expect(modal.getByTestId("export-zip")).toBeVisible();
  await expect(modal.getByTestId("export-folder")).toBeVisible();
  await expect(modal.getByTestId("export-blissweb")).toBeVisible();
  await expect(modal.locator(".wb-publish-guide")).toContainText("Netlify Drop");
  const downloadPromise = page.waitForEvent("download");
  await modal.getByTestId("export-zip").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();

  // 6. Share link, client-side QR, read-only viewer and remix.
  await page.getByTestId("open-share").click();
  const shareInput = page.getByTestId("share-modal").locator("input[readonly]");
  await expect(shareInput).toBeVisible();
  const shareLink = await shareInput.inputValue();
  expect(shareLink).toContain("/share#p=");
  await expect(page.getByTestId("share-modal").locator(".wb-qr svg")).toBeVisible();

  const shared = await context.newPage();
  await shared.goto(shareLink);
  await expect(shared.locator(".share-title")).toBeVisible();
  await expect(shared.locator(".share-frame")).toBeVisible();
  await shared.getByTestId("remix").click();
  await expect(shared).toHaveURL(/\/builder\//);
  await expect(shared.locator(".wb-canvas-page [data-node-id]").first()).toBeVisible();

  expect(consoleErrors, "no console errors").toEqual([]);
});
