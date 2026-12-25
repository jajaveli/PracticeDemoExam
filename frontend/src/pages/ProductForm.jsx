import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import NoticeModal from '../components/NoticeModal'
import defaultImage from '../assets/picture.png'

const EMPTY = {
    article: '', name: '', category_id: '', description: '',
    producer_id: '', supplier_id: '', price: 0, unit_id: '', amount: 0, discount: 0, image: null
}

export default function ProductForm() {
    const { article } = useParams()
    const isEdit = Boolean(article)
    const navigate = useNavigate()
    const token = localStorage.getItem('token')
    const fio = localStorage.getItem('fio')

    const [lookups, setLookups] = useState({ 
        categories: [], 
        producers: [], 
        suppliers: [], 
        units: [] 
    })
    const [form, setForm] = useState(EMPTY)
    const [file, setFile] = useState(null)
    const [preview, setPreview] = useState(null)
    const [imgFail, setImgFail] = useState(false)
    const [modal, setModal] = useState(null)

    const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value })
    const logout = () => { 
        localStorage.removeItem('token'); 
        localStorage.removeItem('role'); 
        localStorage.removeItem('fio'); n
        avigate('/login') }

    useEffect(() => { 
        document.title = isEdit ? 'Редактирование товара' : 'Добавление товара' }, 
        [isEdit])

    useEffect(() => {
        if (!file) { setPreview(null); return }
        const url = URL.createObjectURL(file)
        setPreview(url)
        return () => URL.revokeObjectURL(url)
    }, [file])

    useEffect(() => { setImgFail(false) }, [form.image, preview])

    useEffect(() => {
        axios.get('/api/products/lookups', { headers: { token } })
            .then((r) => setLookups(r.data))
            .catch((e) => setModal({ type: 'error', title: 'Ошибка', message: e.response?.data?.detail || 'Не удалось загрузить справочники.' }))
        if (isEdit) {
            axios.get(`/api/products/${encodeURIComponent(article)}`, { headers: { token } })
                .then((r) => setForm(r.data))
                .catch((e) => setModal({ type: 'error', title: 'Ошибка', message: e.response?.data?.detail || 'Не удалось загрузить товар.' }))
        }
    }, [article, isEdit, token])

    const handleSubmit = async (e) => {
        e.preventDefault()
        const fd = new FormData()
        const fields = ['name', 'category_id', 'description', 'producer_id', 'supplier_id', 'price', 'unit_id', 'amount', 'discount']
        if (!isEdit) fd.append('article', form.article)
        fields.forEach((k) => fd.append(k, form[k] === '' || form[k] == null ? (k === 'description' ? '' : '0') : String(form[k])))
        if (file) fd.append('image', file)
        try {
            if (isEdit) {
                await axios.put(`/api/products/${encodeURIComponent(article)}`, fd, { headers: { token } })
            } else {
                await axios.post('/api/products/', fd, { headers: { token } })
            }
            navigate('/products')
        } catch (err) {
            setModal({ type: 'error', title: 'Ошибка сохранения', message: err.response?.data?.detail || 'Не удалось сохранить товар.' })
        }
    }

    const handleDelete = () => setModal({
        type: 'warning',
        title: 'Удаление товара',
        message: 'Удалить этот товар? Действие необратимо.',
        confirmText: 'Удалить',
        onConfirm: async () => {
            setModal(null)
            try {
                await axios.delete(`/api/products/${encodeURIComponent(article)}`, { headers: { token } })
                navigate('/products')
            } catch (err) {
                setModal({ type: 'error', title: 'Ошибка удаления', message: err.response?.data?.detail || 'Не удалось удалить товар.' })
            }
        }
    })

    const imgSrc = preview || (form.image && !imgFail ? `/api/images/${form.image}` : defaultImage)

    return (
        <div className="page">
            <header>
                <h1>{isEdit ? 'Редактирование товара' : 'Добавление товара'}</h1>
                <div className="header-user">
                    <span>{fio || 'Администратор'}</span>
                    <button type="button" onClick={logout}>Выйти</button>
                </div>
            </header>
            <button type="button" onClick={() => navigate('/products')}>Назад</button>

            <form className="entity-form" onSubmit={handleSubmit}>
                <label>Артикул
                    <input name="article" value={form.article} onChange={setField} maxLength={50} required readOnly={isEdit} disabled={isEdit} />
                </label>
                <div className="img-row">
                    <img src={imgSrc} alt="Фото" onError={() => setImgFail(true)} />
                    <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                </div>
                <label>Наименование
                    <input name="name" value={form.name} onChange={setField} maxLength={50} required />
                </label>
                <label>Категория
                    <select name="category_id" value={form.category_id} onChange={setField} required>
                        <option value="">Выберите...</option>
                        {lookups.categories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                </label>
                <label>Описание
                    <textarea name="description" value={form.description} onChange={setField} maxLength={100} rows="2" />
                </label>
                <label>Производитель
                    <select name="producer_id" value={form.producer_id} onChange={setField} required>
                        <option value="">Выберите...</option>
                        {lookups.producers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                </label>
                <label>Поставщик
                    <select name="supplier_id" value={form.supplier_id} onChange={setField} required>
                        <option value="">Выберите...</option>
                        {lookups.suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                </label>
                <label>Цена
                    <input type="number" name="price" value={form.price} onChange={setField} min="0" step="0.01" required />
                </label>
                <label>Единица измерения
                    <select name="unit_id" value={form.unit_id} onChange={setField} required>
                        <option value="">Выберите...</option>
                        {lookups.units.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                </label>
                <label>Количество на складе
                    <input type="number" name="amount" value={form.amount} onChange={setField} min="0" max="255" step="1" required />
                </label>
                <label>Скидка (%)
                    <input type="number" name="discount" value={form.discount} onChange={setField} min="0" max="100" step="1" />
                </label>
                <div className="toolbar-group">
                    <button type="submit">Сохранить</button>
                    {isEdit && <button type="button" className="btn-danger" onClick={handleDelete}>Удалить товар</button>}
                </div>
            </form>
            <NoticeModal modal={modal} onClose={() => setModal(null)} />
        </div>
    )
}