import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { criarSala, liberarVez, pedirToken, pedirVez, responderVez, statusSala } from './api'

function respostaOk(corpo: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => corpo,
  } as Response
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('post via criarSala', () => {
  it('faz POST em /api/rooms com o nome escolhido no body', async () => {
    fetchMock.mockResolvedValue(respostaOk({ id: 'festa-de-sexta' }))

    const id = await criarSala('Festa de Sexta')

    expect(id).toBe('festa-de-sexta')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/rooms')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json' })
    expect(JSON.parse(init.body)).toEqual({ nome: 'Festa de Sexta' })
  })
})

describe('post com corpo', () => {
  it('pedirToken envia content-type application/json e body JSON', async () => {
    fetchMock.mockResolvedValue(respostaOk({ token: 't', wsUrl: 'wss://x' }))

    await pedirToken('sala-1', 'id-1', 'Ana')

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/rooms/sala-1/token')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json' })
    expect(JSON.parse(init.body)).toEqual({ identity: 'id-1', apelido: 'Ana' })
  })

  it('pedirVez envia o token da sala em Authorization e corpo vazio', async () => {
    fetchMock.mockResolvedValueOnce(respostaOk({ token: 'jwt-1', wsUrl: 'wss://x' }))
    await pedirToken('sala-1', 'id-1', 'Ana')
    fetchMock.mockResolvedValueOnce(respostaOk({ decisao: { resultado: 'ocupado' } }))

    await pedirVez('sala-1')

    const [url, init] = fetchMock.mock.calls[1]
    expect(url).toBe('/api/rooms/sala-1/floor/request')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({
      'content-type': 'application/json',
      authorization: 'Bearer jwt-1',
    })
    expect(JSON.parse(init.body)).toEqual({})
  })

  it('responderVez manda só { aceita } e liberarVez corpo vazio, ambos com o token', async () => {
    fetchMock.mockResolvedValueOnce(respostaOk({ token: 'jwt-2', wsUrl: 'wss://x' }))
    await pedirToken('sala-2', 'id-1', 'Ana')
    fetchMock.mockResolvedValue(respostaOk({ decisao: { resultado: 'recusado' } }))

    await responderVez('sala-2', true)
    await liberarVez('sala-2')

    const [urlA, initA] = fetchMock.mock.calls[1]
    expect(urlA).toBe('/api/rooms/sala-2/floor/answer')
    expect(JSON.parse(initA.body)).toEqual({ aceita: true })
    expect(initA.headers.authorization).toBe('Bearer jwt-2')
    const [urlB, initB] = fetchMock.mock.calls[2]
    expect(urlB).toBe('/api/rooms/sala-2/floor/release')
    expect(JSON.parse(initB.body)).toEqual({})
    expect(initB.headers.authorization).toBe('Bearer jwt-2')
  })

  it('sem token guardado para a sala, não envia Authorization', async () => {
    fetchMock.mockResolvedValue(respostaOk({ decisao: { resultado: 'ocupado' } }))
    await pedirVez('sala-sem-token')
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ 'content-type': 'application/json' })
  })
})

describe('erro HTTP', () => {
  it('lança com status quando a resposta não é ok', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 400 } as Response)

    await expect(criarSala('festa')).rejects.toMatchObject({ status: 400 })
  })
})

describe('statusSala', () => {
  it('faz GET em /api/rooms/:id e devolve o status', async () => {
    fetchMock.mockResolvedValue(respostaOk({ existe: true, participantes: 2 }))

    const status = await statusSala('festa-de-sexta')

    expect(status).toEqual({ existe: true, participantes: 2 })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/rooms/festa-de-sexta')
    expect(init?.method ?? 'GET').toBe('GET')
  })

  it('rejeita quando a resposta não é ok', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) } as Response)
    await expect(statusSala('x')).rejects.toBeTruthy()
  })
})
