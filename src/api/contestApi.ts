import api from './axios'

export interface ContestBanner {
  bannerPath: string | null
  enabled: boolean
}

export interface ContestParticipant {
  id?: string
  name?: string
  phone?: string
  orders: number
}

export const getContestBanner = async (): Promise<ContestBanner> =>
  (await api.get('/contest/banner')).data

export const updateContestBanner = async (
  dto: Partial<ContestBanner>,
): Promise<ContestBanner> => (await api.put('/contest/banner', dto)).data

export const deleteContestBanner = async (): Promise<ContestBanner> =>
  (await api.delete('/contest/banner')).data

export const uploadImage = async (file: File): Promise<string> => {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/upload', form)
  return data.path
}

export const getContestParticipants = async (): Promise<ContestParticipant[]> =>
  (await api.get('/contest/participants')).data
