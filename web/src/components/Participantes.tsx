import { useRef, useState } from 'react'
import type { Participante } from '../hooks/useSala'

interface ParticipantesProps {
  participantes: Participante[]
  aoRenomear: (nome: string) => void
}

export function Participantes({ participantes, aoRenomear }: ParticipantesProps) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  // Enter/Escape desmontam o input; o blur que o navegador dispara na remoção não pode confirmar de novo.
  const encerrado = useRef(false)

  function iniciar(nomeAtual: string) {
    setValor(nomeAtual)
    encerrado.current = false
    setEditando(true)
  }

  function confirmar() {
    if (encerrado.current) return
    encerrado.current = true
    const limpo = valor.trim()
    setEditando(false)
    if (limpo) aoRenomear(limpo)
  }

  return (
    <div>
      <p className="hud-label mb-2">na sala · {participantes.length}</p>
      <ul className="roster flex flex-wrap gap-2">
        {participantes.map((p) => (
          <li
            key={p.identity}
            className="chanfro flex items-center gap-2 border border-line bg-panel py-2 pr-3 font-mono text-sm text-ink"
          >
            {p.eu && editando ? (
              <input
                autoFocus
                value={valor}
                maxLength={24}
                aria-label="Seu apelido"
                onChange={(e) => setValor(e.target.value)}
                onBlur={confirmar}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmar()
                  if (e.key === 'Escape') {
                    encerrado.current = true
                    setEditando(false)
                  }
                }}
                className="w-36 border-b border-p1 bg-transparent text-ink focus:outline-none"
              />
            ) : (
              <>
                {p.nome}
                {p.eu && (
                  <>
                    <span className="text-ink-dim">(você)</span>
                    <button
                      type="button"
                      aria-label="Editar apelido"
                      onClick={() => iniciar(p.nome)}
                      className="text-ink-dim hover:text-p1"
                    >
                      ✎
                    </button>
                  </>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
