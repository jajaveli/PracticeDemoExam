import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import NoticeModal from '../components/NoticeModal'

export default function OrderForm() {
    const { orderNumber } = useParams()
    const isEdit = Boolean(orderNumber)
    const navigate = useNavigate()
    const token = localStorage.getItem('token')
    const fio = localStorage.getItem('fio')

    const [lookups, setLookups] = useState({ statuses: [], delivery_points: [], is_id: false })
    const [form, setForm] = useState({ order_number: '', status_id: '', dp_id: '', order_date: '', delivery_date: '' })
    const [modal, setModal] = useState(null)

    const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value })
    const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('role'); localStorage.removeItem('fio'); navigate('/login') }

    useEffect(() => {
        document.title = isEdit ? 'Редактирование заказа' : 'Добавление заказа'
        axios.get('/api/orders/lookups', { headers: { token } })
            .then((r) => setLookups(r.data))
            .catch((e) => setModal({ type: 'error', title: 'Ошибка', message: e.response?.data?.detail || 'Ошибка загрузки справочников.' }))
        if (isEdit) {
            axios.get(`/api/orders/${orderNumber}`, { headers: { token } })
                .then((r) => setForm({
                    order_number: r.data.order_number,
                    status_id: r.data.status_id || '',
                    dp_id: r.data.dp_id || '',
                    order_date: r.data.order_date ? String(r.data.order_date).slice(0, 10) : '',
                    delivery_date: r.data.delivery_date ? String(r.data.delivery_date).slice(0, 10) : ''
                }))
                .catch((e) => setModal({ type: 'error', title: 'Ошибка', message: e.response?.data?.detail || 'Не удалось загрузить заказ.' }))
        }
    }, [orderNumber, isEdit, token])

    const handleSubmit = async (e) => {
        e.preventDefault()
        const body = {
            order_number: !isEdit && !lookups.is_id && form.order_number !== '' ? Number(form.order_number) : null,
            status_id: Number(form.status_id),
            dp_id: form.dp_id ? Number(form.dp_id) : null,
            order_date: form.order_date,
            delivery_date: form.delivery_date || null
        }
        try {
            if (isEdit) {
                await axios.put(`/api/orders/${orderNumber}`, body, { headers: { token } })
            } else {
                await axios.post('/api/orders/', body, { headers: { token } })
            }
            navigate('/orders')
        } catch (err) {
            setModal({ type: 'error', title: 'Ошибка сохранения', message: err.response?.data?.detail || 'Не удалось сохранить заказ.' })
        }
    }

    const handleDelete = () => setModal({
        type: 'warning',
        title: 'Удаление заказа',
        message: 'Удалить этот заказ? Действие необратимо.',
        confirmText: 'Удалить',
        onConfirm: async () => {
            setModal(null)
            try {
                await axios.delete(`/api/orders/${orderNumber}`, { headers: { token } })
                navigate('/orders')
            } catch (err) {
                setModal({ type: 'error', title: 'Ошибка удаления', message: err.response?.data?.detail || 'Не удалось удалить заказ.' })
            }
        }
    })

    return (
        <div className="page">
            <header>
                <h1>{isEdit ? 'Редактирование заказа' : 'Добавление заказа'}</h1>
                <div className="header-user">
                    <span>{fio || 'Администратор'}</span>
                    <button type="button" onClick={logout}>Выйти</button>
                </div>
            </header>
            <button type="button" onClick={() => navigate('/orders')}>Назад</button>

            <form className="entity-form" onSubmit={handleSubmit}>
                {(isEdit || !lookups.is_id) && (
                    <label>Артикул (номер заказа)
                        <input type="number" name="order_number" value={form.order_number} onChange={setField} min="1"
                               placeholder="Пусто — автонумерация" readOnly={isEdit} disabled={isEdit} />
                    </label>
                )}
                <label>Статус заказа
                    <select name="status_id" value={form.status_id} onChange={setField} required>
                        <option value="">Выберите...</option>
                        {lookups.statuses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                </label>
                <label>Адрес пункта выдачи
                    <select name="dp_id" value={form.dp_id} onChange={setField}>
                        <option value="">Не выбран</option>
                        {lookups.delivery_points.map((x) => <option key={x.id} value={x.id}>{x.address}</option>)}
                    </select>
                </label>
                <label>Дата заказа
                    <input type="date" name="order_date" value={form.order_date} onChange={setField} required />
                </label>
                <label>Дата выдачи
                    <input type="date" name="delivery_date" value={form.delivery_date} onChange={setField} />
                </label>
                <div className="toolbar-group">
                    <button type="submit">Сохранить</button>
                    {isEdit && <button type="button" className="btn-danger" onClick={handleDelete}>Удалить заказ</button>}
                </div>
            </form>
            <NoticeModal modal={modal} onClose={() => setModal(null)} />
        </div>
    )
}