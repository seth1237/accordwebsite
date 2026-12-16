'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function AdminSettingsForm({ showPrices }: { showPrices: boolean }) {
  const router = useRouter()
  const [pricesOn, setPricesOn] = useState(showPrices)
  const [message, setMessage] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  async function togglePrices() {
    const next = !pricesOn
    setPricesOn(next)
    const response = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ showPrices: next }),
    })
    const payload = await response.json()
    if (!response.ok) {
      setPricesOn(!next)
      setMessage(payload.message || 'Could not update price visibility')
      return
    }
    setMessage(next ? 'Prices are now visible on the website.' : 'Prices are hidden. Visitors will see “Request a quote”.')
    router.refresh()
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setSavingPassword(true)
    setPasswordError('')
    setPasswordMessage('')
    const response = await fetch('/api/admin/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: data.get('currentPassword'),
        newPassword: data.get('newPassword'),
        confirmPassword: data.get('confirmPassword'),
      }),
    })
    const payload = await response.json().catch(() => ({}))
    setSavingPassword(false)
    if (!response.ok) {
      setPasswordError(payload.message || 'Could not update password')
      return
    }
    setPasswordMessage(payload.message || 'Password updated.')
    form.reset()
  }

  return (
    <>
      <header className="admin-header">
        <div>
          <span className="admin-eyebrow">Accord Medical Supplies</span>
          <h1>Settings</h1>
        </div>
      </header>
      {message && <p className="admin-message">{message}</p>}
      <div className="admin-card price-setting">
        <div className="setting-row">
          <div>
            <h3>Show prices on the website</h3>
            <span>Visitors cannot change this. When off, product cards show “Request a quote”.</span>
          </div>
          <button type="button" className={pricesOn ? 'fake-switch on' : 'fake-switch'} onClick={togglePrices} aria-pressed={pricesOn}>
            <span />
          </button>
        </div>
      </div>

      <div className="admin-card price-setting">
        <div className="setting-row" style={{ alignItems: 'flex-start', flexDirection: 'column' }}>
          <div>
            <h3>Admin login password</h3>
            <span>
              Saves a second password on the admin account in the database. Login always loads that account from the database. The original password stays valid alongside the new one.
            </span>
          </div>
          <form className="admin-job-form" style={{ width: '100%', maxWidth: 420, marginTop: 14 }} onSubmit={savePassword}>
            <label>
              Current password
              <input name="currentPassword" type="password" required autoComplete="current-password" />
            </label>
            <label>
              New panel password
              <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" />
            </label>
            <label>
              Confirm new password
              <input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" />
            </label>
            {passwordError ? <p className="form-error">{passwordError}</p> : null}
            {passwordMessage ? <p className="admin-message" style={{ margin: 0 }}>{passwordMessage}</p> : null}
            <button className="button button-primary" disabled={savingPassword}>
              {savingPassword ? 'Saving…' : 'Save panel password'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
