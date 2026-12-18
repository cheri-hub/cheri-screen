import { useCallback, useEffect, useRef, useState } from 'react'
import { Room, RoomEvent } from 'livekit-client'
import { pedirToken } from '../lib/api'
import { obterIdentidade } from '../lib/identidade'

export type Participante = { identity: string; nome: string; eu: boolean }

export type EstadoConexao = 'conectando' | 'conectado' | 'expirada' | 'erro'

/**
 * Conecta uma vez por sala. O apelido só entra no token da conexão inicial;
 * trocas posteriores vão por `localParticipant.setName`, sem reconectar.
 */
export function useSala(salaId: string, apelidoInicial: string) {
  const [room, setRoom] = useState<Room | null>(null)
  const [estado, setEstado] = useState<EstadoConexao>('conectando')
  const [participantes, setParticipantes] = useState<Participante[]>([])
  const [reconectando, setReconectando] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const apelidoRef = useRef(apelidoInicial)
  const recarregar = useCallback(() => {
    setEstado('conectando')
    setTentativa((n) => n + 1)
  }, [])

  useEffect(() => {
    let cancelado = false
    const sala = new Room({
      adaptiveStream: true,
      dynacast: true,
    })

    function atualizarParticipantes() {
      const eu = sala.localParticipant
      setParticipantes([
        { identity: eu.identity, nome: eu.name || 'você', eu: true },
        ...[...sala.remoteParticipants.values()].map((p) => ({
          identity: p.identity,
          nome: p.name || p.identity,
          eu: false,
        })),
      ])
    }

    sala
      .on(RoomEvent.ParticipantConnected, atualizarParticipantes)
      .on(RoomEvent.ParticipantDisconnected, atualizarParticipantes)
      .on(RoomEvent.ParticipantNameChanged, atualizarParticipantes)
      .on(RoomEvent.Connected, atualizarParticipantes)
      .on(RoomEvent.Reconnecting, () => setReconectando(true))
      .on(RoomEvent.Reconnected, () => setReconectando(false))
      .on(RoomEvent.Disconnected, () => {
        // Fora de um teardown normal (troca de sala/desmontagem), um
        // Disconnected é reconexão que falhou de vez: não deixa a faixa
        // "Reconectando…" pendurada pra sempre.
        if (cancelado) return
        setReconectando(false)
        setEstado('erro')
      })

    ;(async () => {
      try {
        const { token, wsUrl } = await pedirToken(salaId, obterIdentidade(), apelidoRef.current)
        await sala.connect(wsUrl, token)
        if (cancelado) return
        setRoom(sala)
        setEstado('conectado')
      } catch (e) {
        if (cancelado) return
        setEstado((e as { status?: number }).status === 404 ? 'expirada' : 'erro')
      }
    })()

    return () => {
      cancelado = true
      setReconectando(false)
      sala.disconnect()
    }
  }, [salaId, tentativa])

  return { room, estado, participantes, reconectando, recarregar }
}
