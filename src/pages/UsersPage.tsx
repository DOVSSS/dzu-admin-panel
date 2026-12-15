import { useEffect, useState } from 'react'
import type { User, Role, Village } from '../types'
import { getUsers, updateUserRole, deleteUser, updateUserPassword, createUser } from '../api/usersApi'
import { getVillages, setUserVillage } from '../api/villagesApi'
import { getApiErrorMessage } from '../utils/apiError'

const MIN_PASSWORD_LENGTH = 6

const generatePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint32Array(10))
  return Array.from(bytes, b => chars[b % chars.length]).join('')
}

const ROLES: Role[] = ['USER', 'RESTAURANT', 'COURIER', 'ADMIN']

function matchesUser(user: User, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return true
  const text = [user.name, user.email, user.phone].filter(Boolean).join(' ').toLowerCase()
  if (text.includes(query)) return true
  const digits = query.replace(/\D/g, '')
  if (digits.length >= 2) {
    return (user.phone || '').replace(/\D/g, '').includes(digits)
  }
  return false
}

const roleColors: Record<Role, string> = {
  USER: '#64748b',
  RESTAURANT: '#f59e0b',
  COURIER: '#3b82f6',
  ADMIN: '#ef4444',
}

export const UsersPage = () => {
  const [users, setUsers] = useState<User[]>([])
  const [villages, setVillages] = useState<Village[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [passwordUser, setPasswordUser] = useState<User | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState<{ name: string; email: string; phone: string; password: string; role: Role }>(
    { name: '', email: '', phone: '', password: '', role: 'RESTAURANT' },
  )
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const [data, villageList] = await Promise.all([getUsers(), getVillages().catch(() => [])])
      setUsers(data)
      setVillages(villageList)
    } catch {
      setError('Не удалось загрузить пользователей')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleRoleChange = async (id: string, role: Role) => {
    try {
      const updated = await updateUserRole(id, role)
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: updated.role } : u))
    } catch {
      alert('Ошибка при смене роли')
    }
  }

  const handleVillageChange = async (id: string, villageId: string | null) => {
    try {
      const updated = await setUserVillage(id, villageId)
      setUsers(prev => prev.map(u => (u.id === id ? { ...u, villageId: updated.villageId } : u)))
    } catch (e) {
      alert(getApiErrorMessage(e, 'Не удалось сменить село'))
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Удалить пользователя ${name}?`)) return
    try {
      await deleteUser(id)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch {
      alert('Ошибка при удалении')
    }
  }

  const openPasswordModal = (user: User) => {
    setPasswordUser(user)
    setNewPassword(generatePassword())
    setPasswordError('')
  }

  const closePasswordModal = () => {
    if (savingPassword) return
    setPasswordUser(null)
    setNewPassword('')
    setPasswordError('')
  }

  const handlePasswordSave = async () => {
    if (!passwordUser) return
    const password = newPassword.trim()
    if (password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Минимум ${MIN_PASSWORD_LENGTH} символов`)
      return
    }
    try {
      setSavingPassword(true)
      setPasswordError('')
      await updateUserPassword(passwordUser.id, password)
      alert(`Пароль для ${passwordUser.email} изменён.\nНовый пароль: ${password}`)
      setPasswordUser(null)
      setNewPassword('')
    } catch (e) {
      setPasswordError(getApiErrorMessage(e, 'Не удалось сменить пароль'))
    } finally {
      setSavingPassword(false)
    }
  }

  const openCreateModal = () => {
    setCreateForm({ name: '', email: '', phone: '', password: generatePassword(), role: 'RESTAURANT' })
    setCreateError('')
    setCreateOpen(true)
  }

  const closeCreateModal = () => {
    if (creating) return
    setCreateOpen(false)
  }

  const handleCreate = async () => {
    const name = createForm.name.trim()
    const email = createForm.email.trim().toLowerCase()
    const password = createForm.password.trim()
    if (!name) return setCreateError('Укажите имя или название')
    if (!email.includes('@')) return setCreateError('Укажите корректный email')
    if (password.length < MIN_PASSWORD_LENGTH) return setCreateError(`Пароль минимум ${MIN_PASSWORD_LENGTH} символов`)
    try {
      setCreating(true)
      setCreateError('')
      const created = await createUser({
        name,
        email,
        password,
        phone: createForm.phone.trim() || undefined,
        role: createForm.role,
      })
      setUsers(prev => [created, ...prev])
      setCreateOpen(false)
      alert(`Пользователь создан.\nEmail: ${email}\nПароль: ${password}\n\nПередайте эти данные владельцу.`)
    } catch (e) {
      setCreateError(getApiErrorMessage(e, 'Не удалось создать пользователя'))
    } finally {
      setCreating(false)
    }
  }

  const filteredUsers = users.filter(user => matchesUser(user, query))

  if (loading) return <div>Загрузка...</div>
  if (error) return <div style={{ color: '#ef4444' }}>{error}</div>

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, margin: '0 0 24px', flexWrap: 'wrap' }}>
        <h2 className="admin-page-title" style={{ margin: 0, fontSize: 24 }}>👥 Пользователи</h2>
        <button
          onClick={openCreateModal}
          style={{
            padding: '8px 16px',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          + Добавить пользователя
        </button>
      </div>

      <label htmlFor="user-search" style={{ display: 'block', maxWidth: 420, marginBottom: 16 }}>
        <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
          Поиск
        </span>
        <input
          id="user-search"
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') setQuery('')
          }}
          placeholder="Имя, email или телефон"
          autoComplete="off"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            fontSize: 16,
            background: '#fff',
            color: '#1e293b',
          }}
        />
        {query.trim() && (
          <span style={{ display: 'block', marginTop: 6, fontSize: 13, color: '#64748b' }}>
            Найдено {filteredUsers.length} из {users.length}
          </span>
        )}
      </label>

      <div className="admin-table-wrap" style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <th style={th}>Имя</th>
              <th style={th}>Email</th>
              <th style={th}>Телефон</th>
              <th style={th}>Роль</th>
              <th style={th}>Село</th>
              <th style={th}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={6} style={{ ...td, color: '#64748b', textAlign: 'center' }}>
                  {users.length === 0 ? 'Пользователей пока нет' : 'Никого не найдено'}
                </td>
              </tr>
            )}
            {filteredUsers.map(user => (
              <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={td}>{user.name}</td>
                <td style={td}>{user.email}</td>
                <td style={td}>{user.phone || '—'}</td>
                <td style={td}>
                 <select
  value={user.role}
  onChange={e => handleRoleChange(user.id, e.target.value as Role)}
  style={{
    padding: '4px 24px 4px 8px',
    borderRadius: 6,
    border: '1px solid #e2e8f0',
    background: roleColors[user.role],
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none',
    MozAppearance: 'none',
    backgroundImage:
      'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 stroke=%27white%27 stroke-width=%271.5%27 fill=%27none%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 8px center',
  }}
>
  {ROLES.map(r => (
    <option
      key={r}
      value={r}
      style={{ color: '#1e293b', background: '#fff', fontWeight: 500 }}
    >
      {r}
    </option>
  ))}
</select>
                </td>
                <td style={td}>
                  <select
                    value={user.villageId ?? ''}
                    onChange={e => handleVillageChange(user.id, e.target.value || null)}
                    style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 13, background: '#fff', color: '#1e293b' }}
                  >
                    <option value="">—</option>
                    {villages.map(v => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </td>
                <td style={{ ...td, whiteSpace: 'nowrap' }}>
                  <button
                    onClick={() => openPasswordModal(user)}
                    style={{
                      padding: '6px 12px',
                      marginRight: 8,
                      background: '#eff6ff',
                      color: '#2563eb',
                      border: '1px solid #bfdbfe',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >
                    Пароль
                  </button>
                  <button
                    onClick={() => handleDelete(user.id, user.name)}
                    style={{
                      padding: '6px 12px',
                      background: '#fef2f2',
                      color: '#ef4444',
                      border: '1px solid #fecaca',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {createOpen && (
        <div
          onClick={closeCreateModal}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
        >
          <form
            onClick={e => e.stopPropagation()}
            onSubmit={e => {
              e.preventDefault()
              handleCreate()
            }}
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              width: '100%',
              maxWidth: 440,
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 16px', fontSize: 18 }}>Новый пользователь</h3>

            <label style={labelStyle}>Роль</label>
            <select
              value={createForm.role}
              onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as Role }))}
              style={fieldStyle}
            >
              {ROLES.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <label style={labelStyle}>Имя или название</label>
            <input
              type="text"
              value={createForm.name}
              onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
              autoFocus
              autoComplete="off"
              style={fieldStyle}
            />

            <label style={labelStyle}>Email (логин для входа)</label>
            <input
              type="email"
              value={createForm.email}
              onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
              autoComplete="off"
              style={fieldStyle}
            />

            <label style={labelStyle}>Телефон (необязательно)</label>
            <input
              type="tel"
              value={createForm.phone}
              onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))}
              autoComplete="off"
              style={fieldStyle}
            />

            <label style={labelStyle}>Пароль</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={createForm.password}
                onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="off"
                style={{ ...fieldStyle, flex: 1, marginBottom: 0, fontFamily: 'monospace' }}
              />
              <button
                type="button"
                onClick={() => setCreateForm(f => ({ ...f, password: generatePassword() }))}
                disabled={creating}
                style={{
                  padding: '8px 12px',
                  background: '#f8fafc',
                  color: '#1e293b',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                Сгенерировать
              </button>
            </div>

            {createError && (
              <div style={{ color: '#ef4444', fontSize: 13, marginTop: 8 }}>{createError}</div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
              <button
                type="button"
                onClick={closeCreateModal}
                disabled={creating}
                style={{
                  padding: '8px 14px',
                  background: '#fff',
                  color: '#1e293b',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={creating}
                style={{
                  padding: '8px 14px',
                  background: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: creating ? 'default' : 'pointer',
                  fontWeight: 600,
                  opacity: creating ? 0.7 : 1,
                }}
              >
                {creating ? 'Создание...' : 'Создать'}
              </button>
            </div>
          </form>
        </div>
      )}

      {passwordUser && (
        <div
          onClick={closePasswordModal}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
        >
          <form
            onClick={e => e.stopPropagation()}
            onSubmit={e => {
              e.preventDefault()
              handlePasswordSave()
            }}
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              width: '100%',
              maxWidth: 420,
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 4px', fontSize: 18 }}>Смена пароля</h3>
            <div style={{ fontSize: 14, color: '#64748b', marginBottom: 16 }}>
              {passwordUser.name} · {passwordUser.email}
            </div>

            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Новый пароль
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                autoFocus
                autoComplete="off"
                style={{
                  flex: 1,
                  background: '#fff',
                  color: '#1e293b',
                  padding: '8px 10px',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  fontSize: 14,
                  fontFamily: 'monospace',
                }}
              />
              <button
                type="button"
                onClick={() => setNewPassword(generatePassword())}
                disabled={savingPassword}
                style={{
                  padding: '8px 12px',
                  background: '#f8fafc',
                  color: '#1e293b',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                Сгенерировать
              </button>
            </div>
            {passwordError && (
              <div style={{ color: '#ef4444', fontSize: 13, marginTop: 8 }}>{passwordError}</div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
              <button
                type="button"
                onClick={closePasswordModal}
                disabled={savingPassword}
                style={{
                  padding: '8px 14px',
                  background: '#fff',
                  color: '#1e293b',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={savingPassword}
                style={{
                  padding: '8px 14px',
                  background: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: savingPassword ? 'default' : 'pointer',
                  fontWeight: 600,
                  opacity: savingPassword ? 0.7 : 1,
                }}
              >
                {savingPassword ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: '#475569',
  marginBottom: 6,
}

const fieldStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 10px',
  border: '1px solid #e2e8f0',
  borderRadius: 6,
  fontSize: 14,
  marginBottom: 12,
  background: '#fff',
  color: '#1e293b',
  colorScheme: 'light',
}

const th: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontWeight: 600,
  fontSize: 13,
  color: '#64748b',
}

const td: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: 14,
  color: '#1e293b',
}