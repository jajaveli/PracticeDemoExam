import './OrderCard.css'

const formatDate = (value) => {
    if (!value) {
        return ''
    }
    const [year, month, day] = String(value).slice(0, 10).split('-')
    return day && month && year ? `${day}.${month}.${year}` : value
}

export default function OrderCard({ order, canEdit = false, onClick }) {
    return (
        <div
            className={`order-card ${canEdit ? 'editable' : ''}`}
            onClick={canEdit ? onClick : undefined}
            title={canEdit ? 'Нажмите, чтобы редактировать заказ' : undefined}
        >
            <div className="order-details">
                <p><strong>Артикул заказа: {order.order_number}</strong></p>
                <p>Статус заказа: {order.status}</p>
                <p>Адрес пункта выдачи: {order.delivery_address || 'Не указан'}</p>
                <p>Дата заказа: {formatDate(order.order_date)}</p>
            </div>
            <div className="order-delivery">
                <label>Дата доставки</label>
                <p>{order.delivery_date ? formatDate(order.delivery_date) : 'Не указана'}</p>
            </div>
        </div>
    )
}