import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/UserContext';
import apiClient from '../api/client.js';

/** The button and the last check before an account is gone. */
const DeleteAccount = () => {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;

  const close = () => { if (!busy) { setOpen(false); setTyped(''); setError(''); } };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await apiClient.post('/delete-account', { confirm: 'DELETE' });
    } catch (e) {
      console.error('Account deletion failed:', e);
      setError("Your account wasn't fully deleted. Check your connection and try again.");
      setBusy(false);
      return;
    }
    try { localStorage.clear(); sessionStorage.clear(); } catch { /* private browsing */ }
    try { await signOut(); } catch { /* the sign-in no longer exists */ }
    window.location.replace('/');
  };

  const button = { minHeight: '44px', padding: '10px 16px', borderRadius: '8px', fontSize: '15px', cursor: 'pointer' };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{ ...button, width: '100%', background: 'transparent', border: 'none', color: '#fca5a5', fontSize: '13px', textAlign: 'left' }}
      >
        Delete account
      </button>
      {open && createPortal(
        <div
          // Stop here, or the account menu behind would treat this as a click outside it and close.
          onMouseDown={(e) => e.stopPropagation()}
          onClick={close}
          style={{ position: 'fixed', inset: 0, zIndex: 3000, padding: '20px', background: 'rgba(0, 0, 0, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '420px', padding: '24px', borderRadius: '12px', background: '#18181b', border: '1px solid rgba(255, 255, 255, 0.14)', color: '#f4f4f5' }}
          >
            <h2 id="delete-account-title" style={{ fontSize: '20px', fontWeight: 600, margin: '0 0 12px' }}>Delete your account?</h2>
            <p style={{ fontSize: '15px', lineHeight: 1.5, margin: '0 0 12px' }}>
              This deletes your photos, generated images, saved setups, packages and profile. Any credits you have left are lost. It can&apos;t be undone.
            </p>
            <label htmlFor="delete-account-check" style={{ display: 'block', fontSize: '15px', margin: '0 0 6px' }}>Type DELETE to confirm</label>
            <input
              id="delete-account-check"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoFocus
              disabled={busy}
              style={{ width: '100%', boxSizing: 'border-box', minHeight: '44px', padding: '0 12px', fontSize: '16px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.3)', background: '#0c0c10', color: '#f4f4f5' }}
            />
            {error && <p role="alert" style={{ fontSize: '14px', color: '#fca5a5', margin: '12px 0 0' }}>{error}</p>}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button onClick={close} disabled={busy} style={{ ...button, background: 'transparent', border: '1px solid rgba(255, 255, 255, 0.3)', color: '#f4f4f5' }}>
                Keep my account
              </button>
              <button
                onClick={remove}
                disabled={busy || typed.trim() !== 'DELETE'}
                style={{ ...button, background: '#dc2626', border: 'none', color: '#fff', opacity: busy || typed.trim() !== 'DELETE' ? 0.45 : 1 }}
              >
                {busy ? 'Deleting…' : 'Delete account'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default DeleteAccount;
