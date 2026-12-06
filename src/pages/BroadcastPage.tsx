import { useEffect, useState } from 'react'
import {
  broadcastToClients,
  getClientsAudience,
  type BroadcastResult,
  type ClientsAudience,
} from '../api/broadcastApi'

export const BroadcastPage = () => {
  const [audience, setAudience] = useState<ClientsAudience | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BroadcastResult | null>(null)

  useEffect(() => {
    getClientsAudience()
      .then(setAudience)
      .catch(() => setError('Не удалось загрузить аудиторию'))
      .finally(() => setLoading(false))
  }, [])

  const handleSend = async () => {
    const trimmedTitle = title.trim()
    const trimmedBody = body.trim()
    if (!trimmedTitle || !trimmedBody) {
      setError('Заполните заголовок и текст')
      return
    }
    if (
      !window.confirm(
        `Отправить push ${audience?.withPushToken ?? '—'} клиентам с уведомлениями?\n\n«${trimmedTitle}»`,
      )
    ) {
      return
    }

    try {
      setSending(true)
      setError(null)
      setResult(null)
      const res = await broadcastToClients({ title: trimmedTitle, body: trimmedBody })
      setResult(res)
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string | string[] } } }
      const msg = err?.response?.data?.message
      if (!err?.response) {
        setError('Сервер не ответил. Проверьте бэкенд.')
      } else {
        setError(Array.isArray(msg) ? msg[0] : msg || 'Не удалось отправить')
      }
    } finally {
      setSending(false)
    }
  }

  if (loading) return <div style={{ padding: 32 }}>Загрузка...</div>

  return (
    <div>
      <h1 className="admin-page-title" style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
        Push-рассылка
      </h1>
      <p style={{ color: '#64748b', marginBottom: 24, fontSize: 14 }}>
        Только клиенты (роль USER) с установленным приложением и включёнными уведомлениями.
      </p>

      {audience && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <StatCard label="Всего клиентов" value={audience.totalClients} />
          <StatCard label="Получат push" value={audience.withPushToken} accent />
          <StatCard label="Без токена" value={audience.withoutPushToken} />
        </div>
      )}

      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          maxWidth: 560,
        }}
      >
        <label style={labelStyle}>
          Заголовок
          <input
            type="text"
            maxLength={100}
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Например: Обновление приложения"
            style={inputStyle}
          />
        </label>

        <label style={labelStyle}>
          Текст
          <textarea
            maxLength={500}
            rows={5}
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="Текст уведомления: скидка, новая версия в Play Market…"
            style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
          />
        </label>

        <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
          {title.length}/100 · {body.length}/500
        </p>

        {error && (
          <p style={{ color: '#ef4444', fontSize: 14, marginBottom: 12 }}>{error}</p>
        )}

        {result && (
          <div
            style={{
              marginBottom: 16,
              padding: 12,
              borderRadius: 8,
              background: '#ecfdf5',
              color: '#047857',
              fontSize: 14,
            }}
          >
            Отправлено: {result.delivered} из {result.attempted}
            {result.errors > 0 ? ` (ошибок: ${result.errors})` : ''}
          </div>
        )}

        <button
          type="button"
          disabled={sending || !audience?.withPushToken}
          onClick={handleSend}
          style={{
            padding: '10px 24px',
            background: '#6366f1',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            cursor: sending || !audience?.withPushToken ? 'not-allowed' : 'pointer',
            fontWeight: 600,
            opacity: sending || !audience?.withPushToken ? 0.6 : 1,
          }}
        >
          {sending ? 'Отправка...' : 'Отправить клиентам'}
        </button>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent?: boolean
}) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        padding: 16,
        borderLeft: `4px solid ${accent ? '#6366f1' : '#e2e8f0'}`,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
    >
      <div style={{ fontSize: 13, color: '#64748b' }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: accent ? '#6366f1' : '#1e293b' }}>
        {value}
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
  fontSize: 15,
  outline: 'none',
}