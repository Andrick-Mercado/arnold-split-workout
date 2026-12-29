import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const finish = async (page: Page) => {
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Finish' }).click()
}

const logBench = async (page: Page, weight: string, reps: string) => {
  await page.goto('#/plan/day1')
  await page.getByRole('button', { name: 'Start workout' }).click()
  await page.getByLabel('Barbell Bench Press set 1 weight').fill(weight)
  await page.getByLabel('Barbell Bench Press set 1 reps').fill(reps)
  await page.getByRole('button', { name: 'Barbell Bench Press set 1 done' }).click()
}

test('logs workouts, reuses the last numbers and celebrates a record', async ({ page }) => {
  await logBench(page, '185', '8')
  await expect(page.getByRole('region', { name: 'Rest timer' })).toBeVisible()

  // A reload in the middle of a workout must not lose it.
  await page.reload()
  await expect(page.getByLabel('Barbell Bench Press set 1 weight')).toHaveValue('185')

  // A blank set is filled from the one above it.
  await page.getByRole('button', { name: 'Barbell Bench Press set 2 done' }).click()
  await expect(page.getByLabel('Barbell Bench Press set 2 weight')).toHaveValue('185')
  await finish(page)
  await expect(page.getByRole('heading', { name: 'Workout saved' })).toBeVisible()
  await expect(page.getByText('New personal record')).toBeHidden()

  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Shoulders & Arms' })).toBeVisible()

  await logBench(page, '190', '5')
  await expect(page.getByRole('cell', { name: '185 lb × 8' }).first()).toBeVisible()
  await finish(page)
  await expect(page.getByText('New personal record')).toBeVisible()

  await page.getByRole('link', { name: 'See progress' }).click()
  await expect(page.getByRole('img', { name: /Barbell Bench Press: heaviest set/ })).toBeVisible()
  await expect(page.getByText('190 lb', { exact: true }).first()).toBeVisible()
})

test('customizes a day and remembers it', async ({ page }) => {
  await page.goto('#/plan/day1')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await page.getByLabel('Search exercises').fill('pull-up')
  await page.getByRole('button', { name: 'Add Pull-Ups' }).click()
  await expect(page.getByRole('button', { name: /^Pull-Ups/ })).toBeVisible()

  await page.getByRole('button', { name: /^Lat Pulldown/ }).click()
  await expect(page.getByAltText('Lat Pulldown demonstration')).toBeVisible()
  await page.getByLabel('Sets', { exact: true }).fill('5')
  await page.getByRole('button', { name: 'Move Lat Pulldown up' }).click()

  await page.reload()
  const rows = page.getByRole('main').getByRole('listitem').filter({ hasText: '×' })
  await expect(rows.nth(1)).toContainText('Lat Pulldown')
  await expect(rows.nth(1)).toContainText('5 × 8-12')
  await expect(rows.last()).toContainText('Pull-Ups')

  await page.getByRole('button', { name: /^Pull-Ups/ }).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('button', { name: /^Pull-Ups/ })).toBeHidden()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Pull-Ups/ })).toBeVisible()
})

test('previews an exercise before adding it', async ({ page }) => {
  await page.goto('#/plan/day1')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  const dialog = page.getByRole('dialog')
  const row = dialog.getByRole('button', { name: /^Leg Press/ })
  await row.scrollIntoViewIfNeeded()
  await expect(row.locator('img')).toHaveJSProperty('complete', true)
  const position = await row.boundingBox()

  await row.click()
  await expect(dialog.getByRole('heading', { name: 'Leg Press' })).toBeVisible()
  await expect(dialog.getByAltText('Leg Press demonstration')).toBeVisible()

  // Going back returns to the same place in the list, with nothing added.
  await dialog.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(row).toBeFocused()
  expect((await row.boundingBox())?.y).toBeCloseTo(position?.y ?? 0, 0)

  await row.click()
  await dialog.getByRole('button', { name: 'Add to Chest & Back' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: /^Leg Press/ })).toBeVisible()
})

test('creates a custom exercise', async ({ page }) => {
  await page.goto('#/plan/day3')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await page.getByRole('button', { name: 'Create your own exercise' }).click()
  await page.getByLabel('Name').fill('Sissy Squat')
  await page.getByLabel('Muscle group').selectOption('Quads')
  await page.getByRole('button', { name: 'Create and add' }).click()
  await expect(page.getByRole('button', { name: /^Sissy Squat/ })).toContainText('Quads')
})

test('keeps data from the original version of the site', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'arnoldSplitPlan_v1',
      JSON.stringify({ day1: ['pull-ups', 'barbell-bench-press'], day2: [], day3: [] }),
    )
    localStorage.setItem(
      'arnoldSplitProgress_v1',
      JSON.stringify({ exercises: { 'barbell-bench-press': { startingWeight: 95, pr: 205 } } }),
    )
  })
  await page.goto('#day1')
  await expect(page.getByText('2 exercises')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Barbell Bench Press/ })).toContainText('205 lb')
})

test('exports a backup, clears the browser and restores it', async ({ page }) => {
  await logBench(page, '185', '8')
  await finish(page)
  await page.goto('#/settings')
  await page.getByRole('button', { name: 'kg' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export' }).click()
  const backup = await readFile(await (await download).path())

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByRole('button', { name: 'lb' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByLabel('Backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: backup,
  })
  await page.getByRole('button', { name: 'Replace my data' }).click()
  await expect(page.getByRole('button', { name: 'kg' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('#/progress')
  await expect(page.getByText('83.91 kg').first()).toBeVisible()
})

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
})

test('has no accessibility violations and never scrolls sideways', async ({ page }) => {
  const check = async (screen: string) => {
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations, screen).toEqual([])
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, screen).toBe(0)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('#/plan/day1')
  await page.getByRole('button', { name: /^Barbell Bench Press/ }).click()
  await check('plan')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await check('add exercise')
  await page.getByRole('button', { name: /^Pull-Ups/ }).click()
  await expect(page.getByAltText('Pull-Ups demonstration')).toBeVisible()
  await check('exercise preview')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await logBench(page, '185', '8')
  await check('workout')
  await finish(page)
  await expect(page.getByRole('heading', { name: 'Workout saved' })).toBeVisible()
  await check('summary')
  await page.goto('#/progress')
  await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible()
  await check('progress')
  await page.goto('#/settings')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await check('settings')
})
