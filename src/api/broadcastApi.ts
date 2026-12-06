import api from './axios'

export type ClientsAudience = {
  totalClients: number
  withPushToken: number
  withoutPushToken: number
}

export type BroadcastResult = {
  attempted: number
  delivered: number
  errors: number
  totalClients: number
}

export async function getClientsAudience(): Promise<ClientsAudience> {
  const { data } = await api.get<ClientsAudience>('/notifications/clients-audience')
  return data
}

export async function broadcastToClients(payload: {
  title: string
  body: string
}): Promise<BroadcastResult> {
  const { data } = await api.post<BroadcastResult>(
    '/notifications/broadcast/clients',
    payload,
  )
  return data
}