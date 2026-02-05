import { test, expect } from '@playwright/test';

test('main page looks correct', async ({ page }) => {
  await page.goto('http://localhost:4173/');
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1400);
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot({
    maxDiffPixels: 500,
  });
});
