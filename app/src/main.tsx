import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster, toast } from 'sonner'
import { App } from './App'
import { UpdatePrompt } from './components/UpdatePrompt'
import { createLocalStorageRepository } from './data/localStorageRepository'
import { StoreProvider } from './state/StoreProvider'
import { createAppStore } from './state/store'
import './index.css'

const root = createRoot(document.getElementById('root') as HTMLElement)

async function start() {
  // The only place that decides where data lives. See docs/architecture.md.
  const repository = createLocalStorageRepository(window.localStorage)
  const store = createAppStore(repository, {
    onSaveError: () =>
      toast.error('Your last change could not be saved.', {
        id: 'save-error',
        description: 'The browser storage may be full or turned off.',
      }),
    onDamagedData: () =>
      toast.error('Some saved data could not be read and was set aside.', { duration: 10_000 }),
  })

  root.render(
    <StrictMode>
      <StoreProvider store={store}>
        <App />
        <UpdatePrompt />
        <Toaster theme="dark" position="top-center" />
      </StoreProvider>
    </StrictMode>,
  )
  await store.getState().load()
  repository.subscribe(() => void store.getState().load())
}

start().catch(() => {
  root.render(
    <p className="p-8 text-center">
      Your saved data could not be opened. Check that this browser allows site data, then reload.
    </p>,
  )
})
