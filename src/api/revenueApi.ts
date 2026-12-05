import api from './axios'

export type ServiceFeeDebt = {
  kind: 'courier' | 'restaurant'
  id: string
  name: string
  email: string
  owed: number
  orderCount: number
}

export type RevenueSettlement = {
  id: string
  amount: number
  createdAt: string
  kind: 'courier' | 'restaurant'
  displayName: string
  courierId: string | null
  courierName: string | null
  courierEmail: string
  restaurantId: string | null
  restaurantName: string | null
  orderCount: number
}

export type RevenueResponse = {
  totalRevenue: number
  settlements: RevenueSettlement[]
}

/** @deprecated используйте ServiceFeeDebt */
export type CourierDebt = ServiceFeeDebt

export async function getDebts(): Promise<ServiceFeeDebt[]> {
  const { data } = await api.get('/revenue/debts')
  return data
}

export async function settleDebt(kind: 'courier' | 'restaurant', id: string) {
  const path =
    kind === 'restaurant'
      ? `/revenue/settle-restaurant/${id}`
      : `/revenue/settle/${id}`
  const { data } = await api.post(path)
  return data
}

export async function settleCourier(courierId: string) {
  return settleDebt('courier', courierId)
}

export async function getRevenue(from?: string, to?: string): Promise<RevenueResponse> {
  const { data } = await api.get('/revenue', {
    params: {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    },
  })
  return data
}