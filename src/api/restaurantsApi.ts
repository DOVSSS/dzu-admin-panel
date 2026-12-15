import api from './axios'
import type { Restaurant, RestaurantSection } from '../types'

export const getRestaurants = async (): Promise<Restaurant[]> => {
  const { data } = await api.get('/restaurants')
  return data
}

export const updateRestaurantSection = async (
  id: string,
  section: RestaurantSection,
): Promise<Restaurant> => {
  const { data } = await api.patch(`/restaurants/${id}`, { section })
  return data
}

export const updateRestaurantVillage = async (
  id: string,
  villageId: string | null,
): Promise<Restaurant> => {
  const { data } = await api.patch(`/restaurants/${id}`, { villageId })
  return data
}

export const deleteRestaurant = async (id: string): Promise<void> => {
  await api.delete(`/restaurants/${id}`)
}