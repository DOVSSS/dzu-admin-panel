import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Restaurant, RestaurantSection, Village } from '../types'
import {
  getRestaurants,
  deleteRestaurant,
  updateRestaurantSection,
  updateRestaurantVillage,
} from '../api/restaurantsApi'
import { getVillages } from '../api/villagesApi'
import { assetUrl } from '../config'

export const RestaurantsPage = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRestaurants = async () => {
    try {
      setLoading(true)
      const [data, villageList] = await Promise.all([getRestaurants(), getVillages().catch(() => [])])
      setRestaurants(data)
      setVillages(villageList)
    } catch {
      setError('Не удалось загрузить рестораны')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRestaurants()
  }, [])

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Удалить ресторан "${name}"?`)) return
    try {
      await deleteRestaurant(id)
      setRestaurants(prev => prev.filter(r => r.id !== id))
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Ошибка при удалении'
      alert(msg)
    }
  }

  const handleSectionChange = async (id: string, section: RestaurantSection) => {
    try {
      await updateRestaurantSection(id, section)
      setRestaurants(prev => prev.map(r => (r.id === id ? { ...r, section } : r)))
    } catch {
      alert('Не удалось сменить раздел')
    }
  }

  const handleVillageChange = async (id: string, villageId: string | null) => {
    try {
      await updateRestaurantVillage(id, villageId)
      setRestaurants(prev => prev.map(r => (r.id === id ? { ...r, villageId } : r)))
    } catch {
      alert('Не удалось сменить село')
    }
  }

  if (loading) return <div>Загрузка...</div>
  if (error) return <div style={{ color: '#ef4444' }}>{error}</div>

  return (
    <div>
      <h2 className="admin-page-title" style={{ margin: '0 0 24px', fontSize: 24 }}>🍽️ Рестораны</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 16,
      }}>
        {restaurants.map(r => (
          <div key={r.id} style={{
            background: '#fff',
            borderRadius: 12,
            overflow: 'hidden',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          }}>
            <img
              src={assetUrl(r.image)}
              alt={r.name}
              onError={e => (e.currentTarget.src = 'https://placehold.co/400x200?text=No+Image')}
              style={{ width: '100%', height: 160, objectFit: 'cover' }}
            />
            <div style={{ padding: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>{r.name}</div>
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 12 }}>
                slug: {r.slug}
              </div>
              <div style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
                Владелец ID: {r.ownerId ?? '—'}
              </div>
              <label style={{ display: 'block', fontSize: 13, color: '#64748b', marginBottom: 12 }}>
                Раздел
                <select
                  value={r.section ?? 'FOOD'}
                  onChange={e => handleSectionChange(r.id, e.target.value as RestaurantSection)}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 4,
                    padding: '6px 8px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 14,
                  }}
                >
                  <option value="FOOD">🍽️ Еда</option>
                  <option value="BEAUTY">💄 Красота и здоровье</option>
                </select>
              </label>
              <label style={{ display: 'block', fontSize: 13, color: '#64748b', marginBottom: 12 }}>
                Село
                <select
                  value={r.villageId ?? ''}
                  onChange={e => handleVillageChange(r.id, e.target.value || null)}
                  style={{
                    display: 'block',
                    width: '100%',
                    marginTop: 4,
                    padding: '6px 8px',
                    borderRadius: 8,
                    border: `1px solid ${r.villageId ? '#e2e8f0' : '#fcd34d'}`,
                    fontSize: 14,
                  }}
                >
                  <option value="">— не выбрано (заказ всем курьерам) —</option>
                  {villages.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.name}{v.isActive ? '' : ' (выключено)'}
                    </option>
                  ))}
                </select>
              </label>
              <Link
                to={`/orders?restaurantId=${r.id}`}
                style={{
                  display: 'block',
                  width: '100%',
                  marginBottom: 8,
                  padding: '8px',
                  textAlign: 'center',
                  background: '#eff6ff',
                  color: '#2563eb',
                  border: '1px solid #bfdbfe',
                  borderRadius: 8,
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                Заказы ресторана
              </Link>
              <button
                onClick={() => handleDelete(r.id, r.name)}
                style={{
                  width: '100%',
                  padding: '8px',
                  background: '#fef2f2',
                  color: '#ef4444',
                  border: '1px solid #fecaca',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                Удалить ресторан
              </button>
            </div>
          </div>
        ))}

        {restaurants.length === 0 && (
          <div style={{ color: '#94a3b8', gridColumn: '1/-1' }}>
            Рестораны не найдены
          </div>
        )}
      </div>
    </div>
  )
}