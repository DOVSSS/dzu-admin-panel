import { useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import type { Village } from '../types'
import {
  createVillage,
  deleteVillage,
  getVillageRoutes,
  getVillages,
  saveVillageRoutes,
  updateVillage,
} from '../api/villagesApi'
import { getApiErrorMessage } from '../utils/apiError'

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

export const VillagesPage = () => {
  const [villages, setVillages] = useState<Village[]>([])
  const [routes, setRoutes] = useState<Record<string, number>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [intraFee, setIntraFee] = useState(200)
  const [fallbackFee, setFallbackFee] = useState(150)
  const [newName, setNewName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingRoutes, setSavingRoutes] = useState(false)
  const [savingIntra, setSavingIntra] = useState(false)
  const [notice, setNotice] = useState('')

  const load = async () => {
    try {
      setLoading(true)
      const [villageList, routeList, settings] = await Promise.all([
        getVillages(),
        getVillageRoutes(),
        api.get('/settings').then(r => r.data),
      ])
      setVillages(villageList)
      setRoutes(Object.fromEntries(routeList.map(r => [pairKey(r.villageAId, r.villageBId), r.fee])))
      setDrafts({})
      setIntraFee(settings.intraVillageFee ?? 200)
      setFallbackFee(settings.deliveryFee ?? 150)
    } catch (e) {
      setError(getApiErrorMessage(e, 'Не удалось загрузить сёла'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const flash = (text: string) => {
    setNotice(text)
    setTimeout(() => setNotice(''), 3000)
  }

  const activeVillages = useMemo(() => villages.filter(v => v.isActive), [villages])

  const missingPairs = useMemo(() => {
    let missing = 0
    for (let i = 0; i < activeVillages.length; i++) {
      for (let j = i + 1; j < activeVillages.length; j++) {
        const key = pairKey(activeVillages[i].id, activeVillages[j].id)
        const draft = drafts[key]
        const filled = draft !== undefined ? draft.trim() !== '' : routes[key] !== undefined
        if (!filled) missing++
      }
    }
    return missing
  }, [activeVillages, routes, drafts])

  const handleAdd = async () => {
    const name = newName.trim()
    if (!name) return
    try {
      const created = await createVillage({ name, sortOrder: villages.length })
      setVillages(prev => [...prev, created])
      setNewName('')
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось добавить село'))
    }
  }

  const handleRename = async (village: Village) => {
    const name = window.prompt('Новое название', village.name)?.trim()
    if (!name || name === village.name) return
    try {
      const updated = await updateVillage(village.id, { name })
      setVillages(prev => prev.map(v => (v.id === village.id ? updated : v)))
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось переименовать'))
    }
  }

  const handleToggle = async (village: Village) => {
    try {
      const updated = await updateVillage(village.id, { isActive: !village.isActive })
      setVillages(prev => prev.map(v => (v.id === village.id ? updated : v)))
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось сохранить'))
    }
  }

  const handleDelete = async (village: Village) => {
    if (!window.confirm(
      `Удалить «${village.name}»? У пользователей и ресторанов этого села село сбросится, цены пар удалятся. Обычно достаточно выключить.`,
    )) return
    try {
      await deleteVillage(village.id)
      await load()
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось удалить'))
    }
  }

  const handleSaveIntra = async () => {
    try {
      setSavingIntra(true)
      const { data } = await api.patch('/settings', { intraVillageFee: intraFee })
      setIntraFee(data.intraVillageFee)
      flash('Цена внутри села сохранена')
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось сохранить'))
    } finally {
      setSavingIntra(false)
    }
  }

  const handleSaveRoutes = async () => {
    const changes: Array<{ villageAId: string; villageBId: string; fee: number | null }> = []
    for (const [key, raw] of Object.entries(drafts)) {
      const [villageAId, villageBId] = key.split('|')
      const value = raw.trim()
      if (value === '') {
        if (routes[key] !== undefined) changes.push({ villageAId, villageBId, fee: null })
        continue
      }
      const fee = Number(value)
      if (!Number.isInteger(fee) || fee < 0) {
        alert('Цена должна быть целым числом от 0')
        return
      }
      if (routes[key] !== fee) changes.push({ villageAId, villageBId, fee })
    }
    if (changes.length === 0) {
      setDrafts({})
      return
    }
    try {
      setSavingRoutes(true)
      const saved = await saveVillageRoutes(changes)
      setRoutes(Object.fromEntries(saved.map(r => [pairKey(r.villageAId, r.villageBId), r.fee])))
      setDrafts({})
      flash(`Сохранено пар: ${changes.length}`)
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось сохранить цены'))
    } finally {
      setSavingRoutes(false)
    }
  }

  const cellValue = (key: string) => drafts[key] ?? (routes[key] !== undefined ? String(routes[key]) : '')

  if (loading) return <div>Загрузка...</div>
  if (error) return <div style={{ color: '#ef4444' }}>{error}</div>

  return (
    <div>
      <h2 className="admin-page-title" style={{ margin: '0 0 24px', fontSize: 24, color: '#0f172a' }}>🏘️ Сёла и цены доставки</h2>

      {notice && <div style={noticeStyle}>✅ {notice}</div>}

      <div style={card}>
        <h3 style={h3}>Цена внутри села</h3>
        <p style={hint}>
          Когда ресторан и клиент в одном селе. Одна цена для всех сёл.
        </p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="number"
            min={0}
            value={intraFee}
            onChange={e => setIntraFee(Number(e.target.value))}
            style={{ ...input, width: 140 }}
          />
          <span>₽</span>
          <button onClick={handleSaveIntra} disabled={savingIntra} style={primaryBtn}>
            {savingIntra ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
        <p style={{ ...hint, marginTop: 12, marginBottom: 0 }}>
          Если у клиента или ресторана не выбрано село, либо цена пары ниже не заполнена, берётся
          запасная цена доставки из «Настроек»: сейчас {fallbackFee} ₽.
        </p>
      </div>

      <div style={card}>
        <h3 style={h3}>Цены между сёлами</h3>
        <p style={hint}>
          Цена одинаковая в обе стороны. Пустая ячейка — запасная цена {fallbackFee} ₽.
          {missingPairs > 0 && (
            <span style={{ color: '#b45309', fontWeight: 600 }}> Не заполнено пар: {missingPairs}.</span>
          )}
        </p>
        <div className="admin-table-wrap" style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ ...matrixHead, position: 'sticky', left: 0, background: '#f8fafc', zIndex: 1 }} />
                {activeVillages.map(v => (
                  <th key={v.id} style={matrixHead}>{v.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeVillages.map(row => (
                <tr key={row.id}>
                  <th style={{ ...matrixHead, textAlign: 'left', position: 'sticky', left: 0, background: '#f8fafc', zIndex: 1 }}>
                    {row.name}
                  </th>
                  {activeVillages.map(col => {
                    if (row.id === col.id) {
                      return (
                        <td key={col.id} style={{ ...matrixCell, background: '#f1f5f9', color: '#64748b', textAlign: 'center' }}>
                          {intraFee}
                        </td>
                      )
                    }
                    const key = pairKey(row.id, col.id)
                    const value = cellValue(key)
                    const changed = drafts[key] !== undefined
                    return (
                      <td key={col.id} style={matrixCell}>
                        <input
                          type="number"
                          min={0}
                          value={value}
                          placeholder="—"
                          onChange={e => setDrafts(prev => ({ ...prev, [key]: e.target.value }))}
                          style={{
                            width: 64,
                            padding: '4px 6px',
                            border: `1px solid ${changed ? '#6366f1' : value === '' ? '#fcd34d' : '#e2e8f0'}`,
                            background: value === '' ? '#fffbeb' : '#fff',
                            color: '#1e293b',
                            colorScheme: 'light',
                            borderRadius: 6,
                            fontSize: 13,
                          }}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={handleSaveRoutes}
          disabled={savingRoutes || Object.keys(drafts).length === 0}
          style={{ ...primaryBtn, marginTop: 16, opacity: savingRoutes || Object.keys(drafts).length === 0 ? 0.5 : 1 }}
        >
          {savingRoutes ? 'Сохранение...' : 'Сохранить цены'}
        </button>
      </div>

      <div style={card}>
        <h3 style={h3}>Список сёл</h3>
        <p style={hint}>Выключенное село не видно клиентам и курьерам при выборе, но уже выбравшие его сохраняют.</p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="Название нового села"
            style={{ ...input, flex: 1, minWidth: 200 }}
          />
          <button onClick={handleAdd} style={primaryBtn}>+ Добавить</button>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {villages.map(v => (
              <tr key={v.id} style={{ borderBottom: '1px solid #f1f5f9', opacity: v.isActive ? 1 : 0.5 }}>
                <td style={{ padding: '10px 8px', fontSize: 14 }}>
                  {v.name} {v.isCity && <span style={{ color: '#64748b', fontSize: 12 }}>(город)</span>}
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button onClick={() => handleRename(v)} style={smallBtn}>Переименовать</button>
                  <button onClick={() => handleToggle(v)} style={smallBtn}>
                    {v.isActive ? 'Выключить' : 'Включить'}
                  </button>
                  <button onClick={() => handleDelete(v)} style={{ ...smallBtn, color: '#ef4444', borderColor: '#fecaca' }}>
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  marginBottom: 20,
}

const h3: React.CSSProperties = { fontSize: 16, fontWeight: 600, margin: '0 0 8px', color: '#0f172a' }

const hint: React.CSSProperties = { fontSize: 13, color: '#64748b', margin: '0 0 16px' }

const input: React.CSSProperties = {
  padding: '8px 10px',
  border: '1px solid #e2e8f0',
  borderRadius: 8,
  fontSize: 15,
  color: '#1e293b',
  background: '#fff',
  colorScheme: 'light',
}

const primaryBtn: React.CSSProperties = {
  padding: '8px 18px',
  background: '#6366f1',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  cursor: 'pointer',
  fontWeight: 500,
  fontSize: 14,
}

const smallBtn: React.CSSProperties = {
  padding: '5px 10px',
  marginLeft: 6,
  background: '#fff',
  color: '#1e293b',
  border: '1px solid #e2e8f0',
  borderRadius: 6,
  cursor: 'pointer',
  fontSize: 13,
}

const matrixHead: React.CSSProperties = {
  padding: '6px 8px',
  fontWeight: 600,
  color: '#475569',
  whiteSpace: 'nowrap',
  borderBottom: '1px solid #e2e8f0',
}

const matrixCell: React.CSSProperties = {
  padding: 3,
  borderBottom: '1px solid #f1f5f9',
}

const noticeStyle: React.CSSProperties = {
  marginBottom: 16,
  padding: '10px 14px',
  background: '#ecfdf5',
  color: '#047857',
  borderRadius: 8,
  fontSize: 14,
}
