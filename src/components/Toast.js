import React from 'react'

export default function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          <strong>{toast.type === 'success' ? 'OK' : 'Erro'}</strong>
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  )
}
