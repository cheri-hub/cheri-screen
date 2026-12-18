import { act, fireEvent, render, screen } from '@testing-library/react'
import { Room, RoomEvent, Track } from 'livekit-client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Player } from './Player'

function trackFalso(source: Track.Source) {
  return { source, attach: vi.fn(), detach: vi.fn() }
}

type Pub = { isSubscribed?: boolean; source: Track.Source; track: ReturnType<typeof trackFalso> }

function salaFalsa(remotas: Pub[] = [], locais: Pub[] = []) {
  const ouvintes = new Map<string, ((...a: unknown[]) => void)[]>()
  const participante = { trackPublications: new Map(remotas.map((p, i) => [String(i), p])) }
  const sala = {
    canPlaybackAudio: true,
    startAudio: vi.fn(),
    remoteParticipants: new Map(remotas.length ? [['p1', participante]] : []),
    localParticipant: {
      trackPublications: new Map(locais.map((p, i) => [String(i), p])),
    },
    on(e: string, cb: (...a: unknown[]) => void) {
      ouvintes.set(e, [...(ouvintes.get(e) ?? []), cb])
      return sala
    },
    off(e: string, cb: (...a: unknown[]) => void) {
      ouvintes.set(e, (ouvintes.get(e) ?? []).filter((c) => c !== cb))
      return sala
    },
    emitir(e: string, ...args: unknown[]) {
      for (const cb of ouvintes.get(e) ?? []) cb(...args)
    },
  }
  return sala
}

const montar = (sala: ReturnType<typeof salaFalsa>) =>
  render(<Player room={sala as unknown as Room} />)

describe('Player — entrar no meio da transmissão', () => {
  beforeEach(() => localStorage.clear())

  it('anexa uma tela já assinada ao montar', () => {
    const track = trackFalso(Track.Source.ScreenShare)
    montar(salaFalsa([{ isSubscribed: true, source: Track.Source.ScreenShare, track }]))
    expect(track.attach).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Ninguém está compartilhando agora')).toBeNull()
  })

  it('ignora publicações não assinadas e mostra o aviso', () => {
    const track = trackFalso(Track.Source.ScreenShare)
    montar(salaFalsa([{ isSubscribed: false, source: Track.Source.ScreenShare, track }]))
    expect(track.attach).not.toHaveBeenCalled()
    expect(screen.queryByText('Ninguém está compartilhando agora')).not.toBeNull()
  })

  it('sem transmissão em andamento mostra o aviso', () => {
    montar(salaFalsa())
    expect(screen.queryByText('Ninguém está compartilhando agora')).not.toBeNull()
  })
})

describe('Player — prévia de quem compartilha', () => {
  it('anexa o vídeo local publicado e mostra "você está no ar" sem controle de som', () => {
    const video = trackFalso(Track.Source.ScreenShare)
    const sala = salaFalsa([], [])
    montar(sala)
    act(() => {
      sala.emitir(RoomEvent.LocalTrackPublished, { source: Track.Source.ScreenShare, track: video })
    })
    expect(video.attach).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(/você está no ar/i)).not.toBeNull()
    expect(screen.queryByRole('slider')).toBeNull()
    expect(screen.queryByText('Ninguém está compartilhando agora')).toBeNull()
  })

  it('anexa publicação local que já existia ao montar', () => {
    const video = trackFalso(Track.Source.ScreenShare)
    montar(salaFalsa([], [{ source: Track.Source.ScreenShare, track: video }]))
    expect(video.attach).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(/você está no ar/i)).not.toBeNull()
  })

  it('nunca anexa o áudio local (evita eco)', () => {
    const audio = trackFalso(Track.Source.ScreenShareAudio)
    const sala = salaFalsa()
    montar(sala)
    act(() => {
      sala.emitir(RoomEvent.LocalTrackPublished, { source: Track.Source.ScreenShareAudio, track: audio })
    })
    expect(audio.attach).not.toHaveBeenCalled()
    expect(screen.queryByText(/você está no ar/i)).toBeNull()
  })

  it('LocalTrackUnpublished desanexa e volta ao aviso', () => {
    const video = trackFalso(Track.Source.ScreenShare)
    const sala = salaFalsa()
    montar(sala)
    const pub = { source: Track.Source.ScreenShare, track: video }
    act(() => sala.emitir(RoomEvent.LocalTrackPublished, pub))
    act(() => sala.emitir(RoomEvent.LocalTrackUnpublished, pub))
    expect(video.detach).toHaveBeenCalled()
    expect(screen.queryByText('Ninguém está compartilhando agora')).not.toBeNull()
  })
})

describe('Player — troca de vez', () => {
  it('o dono anterior sendo desassinado não apaga a prévia de quem assumiu', () => {
    const remoto = trackFalso(Track.Source.ScreenShare)
    const meu = trackFalso(Track.Source.ScreenShare)
    const sala = salaFalsa()
    montar(sala)
    act(() => sala.emitir(RoomEvent.LocalTrackPublished, { source: Track.Source.ScreenShare, track: meu }))
    act(() => sala.emitir(RoomEvent.TrackUnsubscribed, remoto))
    expect(screen.queryByText(/você está no ar/i)).not.toBeNull()
    expect(screen.queryByText('Ninguém está compartilhando agora')).toBeNull()
  })
})

describe('Player — som de quem assiste', () => {
  beforeEach(() => localStorage.clear())

  function comTransmissao() {
    const track = trackFalso(Track.Source.ScreenShare)
    const sala = salaFalsa([{ isSubscribed: true, source: Track.Source.ScreenShare, track }])
    const r = montar(sala)
    return { sala, video: r.container.querySelector('video') as HTMLVideoElement }
  }

  it('mudo e volume aplicam no <video> e são lembrados', () => {
    const { video } = comTransmissao()
    fireEvent.change(screen.getByRole('slider', { name: /volume/i }), { target: { value: '0.4' } })
    expect(video.volume).toBeCloseTo(0.4)
    fireEvent.click(screen.getByRole('button', { name: /silenciar/i }))
    expect(video.muted).toBe(true)
    expect(JSON.parse(localStorage.getItem('cheri-share:som')!)).toEqual({ mudo: true, volume: 0.4 })
  })

  it('restaura o som guardado ao montar', () => {
    localStorage.setItem('cheri-share:som', JSON.stringify({ mudo: true, volume: 0.2 }))
    const { video } = comTransmissao()
    expect(video.muted).toBe(true)
    expect(video.volume).toBeCloseTo(0.2)
    expect(screen.queryByRole('button', { name: /ativar o som/i })).toBeNull()
  })

  it('autoplay bloqueado mostra "Toque para ativar o som" e o clique chama startAudio', () => {
    const track = trackFalso(Track.Source.ScreenShare)
    const sala = salaFalsa([{ isSubscribed: true, source: Track.Source.ScreenShare, track }])
    sala.canPlaybackAudio = false
    montar(sala)
    fireEvent.click(screen.getByRole('button', { name: /toque para ativar o som/i }))
    expect(sala.startAudio).toHaveBeenCalled()
  })

  it('AudioPlaybackStatusChanged(true) esconde o aviso', () => {
    const track = trackFalso(Track.Source.ScreenShare)
    const sala = salaFalsa([{ isSubscribed: true, source: Track.Source.ScreenShare, track }])
    sala.canPlaybackAudio = false
    montar(sala)
    act(() => sala.emitir(RoomEvent.AudioPlaybackStatusChanged, true))
    expect(screen.queryByRole('button', { name: /toque para ativar o som/i })).toBeNull()
  })
})
