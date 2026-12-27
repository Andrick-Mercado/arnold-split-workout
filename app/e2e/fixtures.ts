import { test as base } from '@playwright/test'

const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')

/** Serves a tiny stand-in for the exercise GIFs, so tests never depend on the CDN. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route('https://cdn.jsdelivr.net/**', (route) =>
      route.fulfill({
        contentType: 'image/gif',
        headers: { 'access-control-allow-origin': '*' },
        body: GIF,
      }),
    )
    await use(context)
  },
})

export { expect } from '@playwright/test'
