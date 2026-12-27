import { createContext, type ReactNode, use } from 'react'
import { useStore } from 'zustand'
import type { AppState, AppStore } from './store'

const StoreContext = createContext<AppStore | null>(null)

export function StoreProvider({ store, children }: { store: AppStore; children: ReactNode }) {
  return <StoreContext value={store}>{children}</StoreContext>
}

export function useApp<T>(selector: (state: AppState) => T): T {
  const store = use(StoreContext)
  if (!store) throw new Error('useApp must be used inside StoreProvider')
  return useStore(store, selector)
}
