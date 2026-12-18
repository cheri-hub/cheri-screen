import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

// Cada página vira um chunk: a Home não baixa o livekit-client, que só a Sala usa.
const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })))
const Sala = lazy(() => import('./pages/Sala').then((m) => ({ default: m.Sala })))

export function Rotas() {
  return (
    <Suspense
      fallback={
        <p role="status" aria-label="Carregando" className="hud-label p-6 animate-pulse">
          Carregando…
        </p>
      }
    >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/sala/:id" element={<Sala />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Rotas />
    </BrowserRouter>
  )
}
