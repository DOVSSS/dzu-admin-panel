import { useEffect, useRef, useState } from 'react'
import { assetUrl } from '../config'
import {
  deleteContestBanner,
  getContestBanner,
  getContestParticipants,
  updateContestBanner,
  uploadImage,
  type ContestBanner,
  type ContestParticipant,
} from '../api/contestApi'
import { getApiErrorMessage } from '../utils/apiError'

export const ContestPage = () => {
  const [banner, setBanner] = useState<ContestBanner | null>(null)
  const [participants, setParticipants] = useState<ContestParticipant[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getContestBanner()
      .then(setBanner)
      .catch(e => setError(getApiErrorMessage(e, 'Не удалось загрузить настройки конкурса')))
    getContestParticipants().then(setParticipants).catch(() => undefined)
  }, [])

  const run = async (action: () => Promise<ContestBanner>) => {
    try {
      setBusy(true)
      setError(null)
      setBanner(await action())
    } catch (e) {
      setError(getApiErrorMessage(e, 'Не удалось сохранить'))
    } finally {
      setBusy(false)
    }
  }

  const handleFile = (file?: File) => {
    if (!file) return
    run(async () => updateContestBanner({ bannerPath: await uploadImage(file) }))
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleDelete = () => {
    if (!confirm('Удалить баннер? В приложении останется стандартный оранжевый баннер.')) return
    run(deleteContestBanner)
  }

  if (!banner) {
    return <div style={{ padding: 32 }}>{error ?? 'Загрузка...'}</div>
  }

  return (
    <div>
      <h1 className="admin-page-title" style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Конкурс</h1>

      <div style={cardStyle}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Баннер в приложении</h2>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: 14 }}>
          <input
            type="checkbox"
            checked={banner.enabled}
            disabled={busy}
            onChange={e => run(() => updateContestBanner({ enabled: e.target.checked }))}
          />
          Показывать конкурс клиентам
        </label>

        {banner.bannerPath ? (
          <img
            src={assetUrl(banner.bannerPath)}
            alt="Баннер конкурса"
            style={{ width: '100%', maxWidth: 520, borderRadius: 12, display: 'block', marginBottom: 16 }}
          />
        ) : (
          <div style={{ ...hintStyle, marginBottom: 16 }}>
            Картинка не загружена — в приложении показывается стандартный оранжевый баннер с призами.
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files?.[0])}
        />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button style={buttonStyle('#6366f1', busy)} disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Сохранение...' : banner.bannerPath ? 'Заменить баннер' : 'Загрузить баннер'}
          </button>
          {banner.bannerPath && (
            <button style={buttonStyle('#ef4444', busy)} disabled={busy} onClick={handleDelete}>
              Удалить баннер
            </button>
          )}
        </div>

        <div style={{ ...hintStyle, marginTop: 16 }}>
          Лучше горизонтальная картинка (примерно 1080×400). Под баннером клиент видит свой прогресс: 4 доставленных
          заказа из раздела «Еда» с 19 декабря.
        </div>

        {error && <p style={{ color: '#ef4444', marginTop: 12, fontSize: 14 }}>{error}</p>}
      </div>

      <div style={{ ...cardStyle, marginTop: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
          Участники ({participants.length})
        </h2>
        {participants.length === 0 ? (
          <div style={hintStyle}>Пока никто не сделал 4 заказа.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#64748b' }}>
                <th style={cellStyle}>Имя</th>
                <th style={cellStyle}>Телефон</th>
                <th style={cellStyle}>Заказов</th>
              </tr>
            </thead>
            <tbody>
              {participants.map(p => (
                <tr key={p.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                  <td style={cellStyle}>{p.name || '—'}</td>
                  <td style={cellStyle}>{p.phone || '—'}</td>
                  <td style={cellStyle}>{p.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

const cardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
}

const hintStyle: React.CSSProperties = {
  padding: 12,
  background: '#f8fafc',
  borderRadius: 8,
  fontSize: 13,
  color: '#64748b',
}

const cellStyle: React.CSSProperties = { padding: '8px 6px' }

const buttonStyle = (bg: string, busy: boolean): React.CSSProperties => ({
  padding: '10px 20px',
  background: bg,
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  cursor: 'pointer',
  fontWeight: 500,
  fontSize: 14,
  opacity: busy ? 0.6 : 1,
})
