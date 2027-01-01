import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger', // 'danger' or 'warning'
  loading = false,
}) => {
  if (!isOpen) return null;

  const isDanger = type === 'danger';

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(150, 0, 74, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        padding: '20px',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        className="modal-content"
        style={{
          background: 'linear-gradient(135deg, #fff1dc 0%, #fff1dc 100%)',
          borderRadius: '20px',
          padding: '32px',
          maxWidth: '450px',
          width: '100%',
          boxShadow: '0 20px 60px rgba(60, 6, 22, 0.23), 0 0 0 1px rgba(60, 6, 22, 0.09)',
          position: 'relative',
          border: `1px solid ${isDanger ? '#d8324a' : '#b00055'}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={loading}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'rgba(60, 6, 22, 0.09)',
            border: 'none',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: loading ? 'not-allowed' : 'pointer',
            color: '#3c0616',
            transition: 'all 0.2s ease',
            opacity: loading ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.target.style.background = 'rgba(60, 6, 22, 0.18)';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading) {
              e.target.style.background = 'rgba(60, 6, 22, 0.09)';
            }
          }}
        >
          <X size={18} />
        </button>

        {/* Icon */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '20px',
          }}
        >
          <AlertTriangle
            size={48}
            style={{
              color: isDanger ? '#b3001f' : '#8a4200',
            }}
          />
        </div>

        {/* Title */}
        <h2
          style={{
            margin: 0,
            fontSize: '24px',
            fontWeight: '700',
            color: '#3c0616',
            textAlign: 'center',
            marginBottom: '12px',
          }}
        >
          {title}
        </h2>

        {/* Message */}
        <p
          style={{
            margin: 0,
            fontSize: '15px',
            color: '#3c0616',
            textAlign: 'center',
            marginBottom: '24px',
            lineHeight: '1.6',
          }}
        >
          {message}
        </p>

        {/* Buttons */}
        <div
          style={{
            display: 'flex',
            gap: '12px',
          }}
        >
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px 24px',
              background: 'rgba(60, 6, 22, 0.045)',
              border: '1px solid #b00055',
              borderRadius: '10px',
              color: '#3c0616',
              fontSize: '15px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              opacity: loading ? 0.5 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.target.style.background = 'rgba(60, 6, 22, 0.09)';
                e.target.style.borderColor = '#b00055';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.target.style.background = 'rgba(60, 6, 22, 0.045)';
                e.target.style.borderColor = '#b00055';
              }
            }}
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              flex: 1,
              padding: '12px 24px',
              background: loading
                ? 'rgba(216, 50, 74, 0.86)'
                : isDanger
                ? 'linear-gradient(135deg, #ff9d84 0%, #ff9d84 100%)'
                : 'linear-gradient(135deg, #ffc24d 0%, #ffc24d 100%)',
              border: 'none',
              borderRadius: '10px',
              color: '#3c0616',
              fontSize: '15px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: loading
                ? 'none'
                : isDanger
                ? '0 4px 12px rgba(60, 6, 22, 0.18)'
                : '0 4px 12px rgba(60, 6, 22, 0.18)',
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.target.style.transform = 'translateY(-1px)';
                e.target.style.boxShadow = isDanger
                  ? '0 6px 16px rgba(60, 6, 22, 0.23)'
                  : '0 6px 16px rgba(60, 6, 22, 0.23)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = isDanger
                  ? '0 4px 12px rgba(60, 6, 22, 0.18)'
                  : '0 4px 12px rgba(60, 6, 22, 0.18)';
              }
            }}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationDialog;

