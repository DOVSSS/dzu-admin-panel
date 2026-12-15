import api from './axios'
import type { Village, VillageRoute } from '../types'

export const getVillages = async (): Promise<Village[]> => {
  const { data } = await api.get('/villages/all')
  return data
}

export const createVillage = async (input: Pick<Village, 'name'> & Partial<Village>): Promise<Village> => {
  const { data } = await api.post('/villages', input)
  return data
}

export const updateVillage = async (id: string, input: Partial<Omit<Village, 'id'>>): Promise<Village> => {
  const { data } = await api.patch(`/villages/${id}`, input)
  return data
}

export const deleteVillage = async (id: string): Promise<void> => {
  await api.delete(`/villages/${id}`)
}

export const getVillageRoutes = async (): Promise<VillageRoute[]> => {
  const { data } = await api.get('/villages/routes')
  return data
}

export const saveVillageRoutes = async (
  routes: Array<{ villageAId: string; villageBId: string; fee: number | null }>,
): Promise<VillageRoute[]> => {
  const { data } = await api.put('/villages/routes', { routes })
  return data
}

export const setUserVillage = async (userId: string, villageId: string | null) => {
  const { data } = await api.patch(`/users/${userId}/village`, { villageId })
  return data as { villageId: string | null }
}
