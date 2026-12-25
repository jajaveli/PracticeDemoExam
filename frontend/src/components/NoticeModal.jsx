const ICONS = { error: '✕', warning: '!', info: 'i' }

export default function NoticeModal({ modal, onClose }) {
    if (!modal) return null
    const type = modal.type || 'info'
    return (
        <div className="notice-overlay" onClick={onClose}>
            <div className="notice-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="notice-header">
                    <span className={`notice-icon notice-${type}`}>{ICONS[type]}</span>
                    <h3>{modal.title}</h3>
                </div>
                <p>{modal.message}</p>
                <div className="notice-actions">
                    {modal.onConfirm ? (
                        <>
                            <button type="button" className="btn-danger" onClick={modal.onConfirm}>
                                {modal.confirmText || 'Подтвердить'}
                            </button>
                            <button type="button" onClick={onClose}>Отмена</button>
                        </>
                    ) : (
                        <button type="button" onClick={onClose}>ОК</button>
                    )}
                </div>
            </div>
        </div>
    )
}