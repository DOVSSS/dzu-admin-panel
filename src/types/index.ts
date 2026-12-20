export type Role = 'USER' | 'RESTAURANT' | 'COURIER' | 'ADMIN'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  phone: string
  avatarPath: string
  createdAt: string
  villageId?: string | null
}

export interface Village {
  id: string
  name: string
  isCity: boolean
  isActive: boolean
  sortOrder: number
}

export interface VillageRoute {
  villageAId: string
  villageBId: string
  fee: number
}

export interface RestaurantProductRef {
  id: string
}

export interface Restaurant {
  id: string
  name: string
  slug: string
  image: string
  ownerId: string | null
  createdAt: string
  section?: RestaurantSection
  villageId?: string | null
  products?: RestaurantProductRef[]
}

export type RestaurantSection = 'FOOD' | 'BEAUTY'

export interface OrderItem {
  id: string
  productId?: string
  productName: string
  quantity: number
  price: number
  productImage: string
  restaurantId?: string | null
  restaurantName?: string | null
}

export interface OrderRestaurant {
  id: string
  name: string
}

export type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'READY'
  | 'DELIVERING'
  | 'DELIVERED'
  | 'CANCELLED'

export type OrderType = 'FOOD' | 'TAXI' | 'COURIER' | 'PICKUP' | 'DINE_IN'

export type CourierVehicleType = 'CAR' | 'PICKUP' | 'TRUCK'

export interface Order {
  id: string
  reference: string
  status: OrderStatus
  type?: OrderType
  total: number
  deliveryAddress: string | null
  destinationAddress?: string | null
  vehicleType?: CourierVehicleType | null
  outOfVillage?: boolean
  comment?: string | null
  createdAt: string
  user: (Pick<User, 'id' | 'email' | 'name' | 'phone'> & { address?: string }) | null
  courierId?: string | null
  courier?: { id: string; name: string; phone: string } | null
  items: OrderItem[]
  restaurants?: OrderRestaurant[]
}