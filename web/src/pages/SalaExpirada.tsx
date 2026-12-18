import { useState } from 'react'
import { Link } from 'react-router-dom'
import { criarSala } from '../lib/api'

interface SalaExpiradaProps {
  nome: string
  aoCriada: () => void
}

export function SalaExpirada({ nome, aoCriada }: SalaExpiradaProps) {
  const [criando, setCriando] = useState(false)
  const [erro, setErro] = useState(false)

  async function criar() {
    setCriando(true)
    setErro(false)
    try {
      await criarSala(nome)
      aoCriada()
    } catch {
      setErro(true)
      setCriando(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div className="max-w-sm">
        <p className="hud-label mb-4 text-danger">sala fechada</p>
        <h1 className="font-display text-3xl font-bold uppercase leading-tight">
          Essa sala não existe mais
        </h1>
        <p className="mt-4 text-ink-dim">
          As salas somem sozinhas alguns minutos depois que todo mundo sai. Sem
          drama — dá pra abrir de novo com o mesmo nome.
        </p>
        <button
          type="button"
          onClick={() => void criar()}
          disabled={criando}
          className="btn-cheri mt-8 px-6 py-3 text-sm"
        >
          Criar a sala "{nome}"
        </button>
        {erro && (
          <p className="mt-3 font-mono text-sm text-danger">
            Não deu pra criar agora. Tenta de novo.
          </p>
        )}
        <Link
          to="/"
          className="btn-fantasma mt-4 block px-6 py-3 text-sm"
        >
          Criar uma nova
        </Link>
      </div>
    </main>
  )
}
