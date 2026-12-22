import { useEffect, useRef, useState } from 'react'
import './AddressConfirmDialog.css'

/**
 * Popup that shows the home address that was typed or spoken so it can be checked and edited
 * before the route is looked up.
 *
 * Mount it only while it should be visible (it reads `initialAddress` once, when it opens).
 *
 * @param {object} props
 * @param {string} props.initialAddress
 * @param {(address: string) => void} props.onConfirm called with the (possibly edited) address
 * @param {() => void} props.onCancel
 */
export default function AddressConfirmDialog({ initialAddress, onConfirm, onCancel }) {
  const [address, setAddress] = useState(initialAddress)
  const inputRef = useRef(null)

  useEffect(() => {
    const input = inputRef.current
    input?.focus()
    input?.select()
  }, [])

  const submit = (event) => {
    event.preventDefault()
    if (address.trim()) onConfirm(address)
  }

  return (
    <div
      className="address-confirm__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <form
        className="address-confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-confirm-title"
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
          }
        }}
      >
        <h4 id="address-confirm-title" className="address-confirm__title">Confirm home address</h4>
        <p className="address-confirm__text">
          Please check the address. Edit it if something is wrong, then press <strong>Go</strong>.
        </p>

        <label className="address-confirm__label" htmlFor="address-confirm-input">Student home address</label>
        <textarea
          id="address-confirm-input"
          ref={inputRef}
          className="address-confirm__input"
          rows={3}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          onKeyDown={(event) => {
            // Enter = Go (Shift+Enter would add a new line, which an address does not need)
            if (event.key === 'Enter') submit(event)
          }}
        />

        <div className="address-confirm__actions">
          <button type="button" className="btn btn--outline" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={!address.trim()}>Go</button>
        </div>
      </form>
    </div>
  )
}
