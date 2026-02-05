import { chromium } from '@playwright/test';
import fs from 'fs/promises';

const outDir = '/Users/abhishekmac/Desktop/Hobby Projects/Ichigo-game/ichigo-journey/output/web-game-moving-check';
await fs.mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.keyboard.press('Enter');
await page.waitForTimeout(220);
await page.keyboard.press('Enter');
await page.waitForTimeout(1300);

await page.screenshot({ path: `${outDir}/idle.png` });

await page.keyboard.down('ArrowRight');
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/moving-right.png` });
await page.keyboard.up('ArrowRight');

await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/moving-left.png` });
await page.keyboard.up('ArrowLeft');

const state = await page.evaluate(() => {
  const render = window.render_game_to_text;
  return render ? render() : null;
});
await fs.writeFile(`${outDir}/state.json`, state ?? 'null', 'utf8');

await browser.close();
