import '@testing-library/jest-dom/vitest'

// jsdom does not have these browser features.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.scrollTo = () => {}
