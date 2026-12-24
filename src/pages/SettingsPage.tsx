import { useState, useEffect } from 'react'
import api from '../api/axios'

interface Settings {
  deliveryFee: number
  serviceFee: number
  taxiFee: number
  courierPickupFee: number
  courierTruckFee: number
  taxiOpenTime?: string | null
  taxiCloseTime?: string | null
  taxiIsOpen?: boolean
  minIosVersion?: string
  minAndroidVersion?: string
}

export const SettingsPage = () => {
  const [settings, setSettings] = useState<Settings>({
    deliveryFee: 150,
    serviceFee: 50,
    taxiFee: 200,
    courierPickupFee: 300,
    courierTruckFee: 500,
    minIosVersion: '1.0.0',
    minAndroidVersion: '1.0.0',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsLoading(true)
    api.get('/settings')
      .then(res => setSettings(prev => ({
        ...prev,
        ...res.data,
        minIosVersion: res.data.minIosVersion ?? prev.minIosVersion ?? '1.0.0',
        minAndroidVersion: res.data.minAndroidVersion ?? prev.minAndroidVersion ?? '1.0.0',
      })))
      .catch(() => setError('Не удалось загрузить настройки'))
      .finally(() => setIsLoading(false))
  }, [])

  const handleSave = async () => {
    const open = settings.taxiOpenTime?.trim() || ''
    const close = settings.taxiCloseTime?.trim() || ''
    if ((open && !close) || (!open && close)) {
      setError('Укажите оба времени (с и до) или очистите оба поля для круглосуточного режима')
      return
    }

    const versionRe = /^\d+\.\d+(\.\d+)?$/
    const minIos = (settings.minIosVersion || '').trim()
    const minAndroid = (settings.minAndroidVersion || '').trim()
    if (!versionRe.test(minIos) || !versionRe.test(minAndroid)) {
      setError('Минимальная версия должна быть в виде 1.0.1')
      return
    }

    try {
      setIsSaving(true)
      setError(null)
      setSuccess(false)
      const { data } = await api.patch('/settings', {
        deliveryFee: settings.deliveryFee,
        serviceFee: settings.serviceFee,
        taxiFee: settings.taxiFee,
        courierPickupFee: settings.courierPickupFee,
        courierTruckFee: settings.courierTruckFee,
        taxiOpenTime: open || null,
        taxiCloseTime: close || null,
        minIosVersion: minIos,
        minAndroidVersion: minAndroid,
      })
      setSettings(data)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (e: any) {
      if (!e?.response) {
        setError(
          'Сервер не ответил (сеть или бэкенд на Amvera). Проверьте логи деплоя и что применена миграция taxi_open_time.',
        )
      } else {
        const msg = e.response?.data?.message
        setError(Array.isArray(msg) ? msg[0] : msg || 'Ошибка сохранения')
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) return <div style={{ padding: 32 }}>Загрузка...</div>

  return (
    <div>
      <h1 className="admin-page-title" style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Настройки</h1>

      <div className="admin-settings-card" style={{
        background: '#fff',
        borderRadius: 12,
        padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20 }}>Стоимость доставки и сборов</h2>

        <label style={labelStyle}>
          Запасная стоимость доставки (₽)
          <span style={{ fontSize: 12, fontWeight: 400, color: '#64748b' }}>
            Когда у клиента или ресторана не выбрано село или цена между сёлами не заполнена. Цены по сёлам — в разделе «Сёла».
          </span>
          <input
            type="number"
            min={0}
            value={settings.deliveryFee}
            onChange={e => setSettings(prev => ({ ...prev, deliveryFee: Number(e.target.value) }))}
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Сервисный сбор (₽)
          <input
            type="number"
            min={0}
            value={settings.serviceFee}
            onChange={e => setSettings(prev => ({ ...prev, serviceFee: Number(e.target.value) }))}
            style={inputStyle}
          />
        </label>

        <div style={{ marginTop: 8, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 13, color: '#64748b' }}>
          Сервисный сбор один для всех разделов: еда, красота, такси, вызов курьера. Клиент видит его внутри
          стоимости доставки (например, {settings.deliveryFee} + {settings.serviceFee} = {settings.deliveryFee + settings.serviceFee} ₽),
          а курьер — отдельно, как свой долг. При самовывозе и «В зал» сбор показывается отдельной строкой и его должен ресторан.
        </div>

        <h2 style={{ fontSize: 16, fontWeight: 600, margin: '28px 0 20px' }}>Такси</h2>

        <label style={labelStyle}>
          Стоимость поездки на такси (₽)
          <input
            type="number"
            min={0}
            value={settings.taxiFee}
            onChange={e => setSettings(prev => ({ ...prev, taxiFee: Number(e.target.value) }))}
            style={inputStyle}
          />
        </label>

        <div style={{ marginTop: 8, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 13, color: '#64748b' }}>
          Клиент видит {settings.taxiFee + settings.serviceFee} ₽: поездка {settings.taxiFee} ₽ + сервисный сбор {settings.serviceFee} ₽.
        </div>

        <h3 style={{ fontSize: 14, fontWeight: 600, margin: '20px 0 12px', color: '#374151' }}>
          Время работы (МСК)
        </h3>

        {settings.taxiOpenTime && settings.taxiCloseTime && (
          <div style={{
            marginBottom: 16,
            padding: '10px 12px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            background: settings.taxiIsOpen ? '#ecfdf5' : '#fef2f2',
            color: settings.taxiIsOpen ? '#047857' : '#b91c1c',
          }}>
            {settings.taxiIsOpen
              ? 'Сейчас такси принимает заказы'
              : `Сейчас закрыто · откроется в ${settings.taxiOpenTime}`}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 8 }}>
          <label style={{ ...labelStyle, marginBottom: 0, minWidth: 140 }}>
            С
            <input
              type="time"
              value={settings.taxiOpenTime ?? ''}
              onChange={e => setSettings(prev => ({
                ...prev,
                taxiOpenTime: e.target.value || null,
              }))}
              style={inputStyle}
            />
          </label>
          <label style={{ ...labelStyle, marginBottom: 0, minWidth: 140 }}>
            До
            <input
              type="time"
              value={settings.taxiCloseTime ?? ''}
              onChange={e => setSettings(prev => ({
                ...prev,
                taxiCloseTime: e.target.value || null,
              }))}
              style={inputStyle}
            />
          </label>
        </div>

        <div style={{ marginTop: 8, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 13, color: '#64748b' }}>
          Оставьте оба поля пустыми, если такси доступно круглосуточно. Время считается по Москве, как у ресторанов.
        </div>

        <h2 style={{ fontSize: 16, fontWeight: 600, margin: '28px 0 20px' }}>Вызов курьера (по селу)</h2>

        <label style={labelStyle}>
          Легковая (₽)
          <input type="number" value={settings.taxiFee} disabled style={{ ...inputStyle, background: '#f1f5f9' }} />
        </label>

        <label style={labelStyle}>
          Пикап (₽)
          <input
            type="number"
            min={0}
            value={settings.courierPickupFee}
            onChange={e => setSettings(prev => ({ ...prev, courierPickupFee: Number(e.target.value) }))}
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Бортовая машина (₽)
          <input
            type="number"
            min={0}
            value={settings.courierTruckFee}
            onChange={e => setSettings(prev => ({ ...prev, courierTruckFee: Number(e.target.value) }))}
            style={inputStyle}
          />
        </label>

        <div style={{ marginTop: 8, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 13, color: '#64748b' }}>
          Легковая стоит как такси — меняется полем «Стоимость поездки на такси». К цене по селу клиенту прибавляется
          сервисный сбор. За село цена договорная с курьером, но сбор курьер всё равно должен.
        </div>

        <h2 style={{ fontSize: 16, fontWeight: 600, margin: '28px 0 20px' }}>Обязательное обновление приложения</h2>

        <label style={labelStyle}>
          Минимальная версия iOS
          <input
            type="text"
            inputMode="decimal"
            placeholder="1.0.1"
            value={settings.minIosVersion ?? ''}
            onChange={e => setSettings(prev => ({ ...prev, minIosVersion: e.target.value }))}
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Минимальная версия Android
          <input
            type="text"
            inputMode="decimal"
            placeholder="1.0.1"
            value={settings.minAndroidVersion ?? ''}
            onChange={e => setSettings(prev => ({ ...prev, minAndroidVersion: e.target.value }))}
            style={inputStyle}
          />
        </label>

        <div style={{ marginTop: 8, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 13, color: '#64748b' }}>
          Клиенты с версией ниже указанной увидят экран «Обновите приложение». Поднимайте минимум только после того,
          как новая сборка уже доступна в App Store и Google Play. iOS и Android можно вести отдельно.
        </div>

        {error && <p style={{ color: '#ef4444', marginTop: 12, fontSize: 14 }}>{error}</p>}
        {success && <p style={{ color: '#22c55e', marginTop: 12, fontSize: 14 }}>✅ Сохранено!</p>}

        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            marginTop: 20,
            padding: '10px 24px',
            background: '#6366f1',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontWeight: 500,
            fontSize: 14,
            opacity: isSaving ? 0.6 : 1,
          }}
        >
          {isSaving ? 'Сохранение...' : 'Сохранить'}
        </button>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontSize: 14,
  fontWeight: 500,
  color: '#374151',
  marginBottom: 16,
}

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  border: '1px solid #e2e8f0',
  borderRadius: 8,
  fontSize: 16,
  outline: 'none',
}