import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import NoticeModal from '../components/NoticeModal'
import './Products.css'

const fmtDate = (d) => d ? String(d).slice(0, 10).split('-').reverse().join('.') : '—'

export default function Orders() {
    const [orders, setOrders] = useState([])
    const [modal, setModal] = useState(null)
    const navigate = useNavigate()
    const token = localStorage.getItem('token')
    const isAdmin = localStorage.getItem('role') === '1'
    const fio = localStorage.getItem('fio')

    const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('role'); localStorage.removeItem('fio'); navigate('/login') }

    useEffect(() => {
        document.title = 'Заказы'
        axios.get('/api/orders/', { headers: { token } })
            .then((r) => setOrders(r.data))
            .catch((e) => setModal({
                type: 'error',
                title: 'Ошибка',
                message: e.response?.data?.detail || 'Не удалось загрузить заказы.',
                onConfirm: e.response?.status === 401 ? logout : undefined,
                confirmText: 'Войти'
            }))
    }, [token])

    return (
        <div className="page">
            <header>
                <h1>Заказы</h1>
                <div className="header-user">
                    <span>{fio || 'Пользователь'}</span>
                    <button type="button" onClick={logout}>Выйти</button>
                </div>
            </header>
            <div className="toolbar">
                <div className="toolbar-group">
                    <button type="button" onClick={() => navigate('/products')}>Назад</button>
                    {isAdmin && <button type="button" onClick={() => navigate('/orders/new')}>Добавить заказ</button>}
                </div>
            </div>
            {orders.length === 0 ? <p>Заказы не найдены.</p> : orders.map((o) => (
                <div
                    key={o.order_number}
                    className={`order-card ${isAdmin ? 'editable' : ''}`}
                    onClick={isAdmin ? () => navigate(`/orders/${o.order_number}`) : undefined}
                >
                    <div className="order-details">
                        <p><b>Артикул заказа: {o.order_number}</b></p>
                        <p>Статус заказа: {o.status}</p>
                        <p>Адрес пункта выдачи: {o.delivery_address || '—'}</p>
                        <p>Дата заказа: {fmtDate(o.order_date)}</p>
                    </div>
                    <div className="order-delivery">
                        <label>Дата доставки</label>
                        <p>{fmtDate(o.delivery_date)}</p>
                    </div>
                </div>
            ))}
            <NoticeModal modal={modal} onClose={() => setModal(null)} />
        </div>
    )
}