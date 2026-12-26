import { test, expect } from '@playwright/test'

test.describe('Frontend golden path', () => {
  test('homepage loads and navigates to a section', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/.+/)

    await page.getByRole('link', { name: 'News' }).first().click()
    await expect(page).toHaveURL(/\/news/)
  })

  test('articles listing links through to an article detail page', async ({ page }) => {
    await page.goto('/articles')

    const articleLink = page.locator('a[href^="/articles/"]').first()
    test.skip((await articleLink.count()) === 0, 'no seeded articles to link to')

    await articleLink.click()
    await expect(page).toHaveURL(/\/articles\/.+/)
  })

  test('staff page links through to a person with their credited work', async ({ page }) => {
    await page.goto('/staff')

    const personLink = page.locator('article a[href^="/people/"]').first()
    test.skip((await personLink.count()) === 0, 'no seeded staff to link to')

    await personLink.click()
    await expect(page).toHaveURL(/\/people\/.+/)
    await expect(page.getByRole('heading', { name: 'Articles' })).toBeVisible()
  })

  test('search returns results for a known term', async ({ page }) => {
    await page.goto('/search?q=a')

    const resultLink = page.locator('article a[href^="/articles/"]').first()
    test.skip((await resultLink.count()) === 0, 'no seeded articles to search')

    await expect(resultLink).toBeVisible()
  })

  for (const path of ['/missing', '/missing/nested', '/articles/missing/nested']) {
    test(`${path} shows the custom 404 page`, async ({ page }) => {
      const response = await page.goto(path)

      expect(response?.status()).toBe(404)
      await expect(
        page.getByRole('heading', { name: 'This page has gone off the record.' }),
      ).toBeVisible()
    })
  }
})
