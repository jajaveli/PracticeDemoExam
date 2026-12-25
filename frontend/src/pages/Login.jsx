import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import NoticeModal from '../components/NoticeModal'
import './Login.css'

export default function Login() {
    const [login, setLogin] = useState('')
    const [password, setPassword] = useState('')
    const [modal, setModal] = useState(null)
    const navigate = useNavigate()

    useEffect(() => { document.title = 'Авторизация' }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const { data } = await axios.post('/api/auth/', { login, password })
            localStorage.setItem('token', data.token)
            localStorage.setItem('role', String(data.role))
            localStorage.setItem('fio', [data.surname, data.name, data.patronymic].filter(Boolean).join(' '))
            navigate('/products')
        } catch (error) {
            setModal({ type: 'error', title: 'Ошибка входа', message: error.response?.data?.detail || 'Ошибка при входе' })
        }
    }

    const handleGuest = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('role')
        localStorage.removeItem('fio')
        navigate('/products')
    }

    return (
        <>
            <form onSubmit={handleSubmit}>
                <h1>Авторизация</h1>
                <input type="text" placeholder="Логин" required value={login} onChange={(e) => setLogin(e.target.value)} />
                <input type="password" placeholder="Пароль" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="submit">Войти</button>
                <button type="button" onClick={handleGuest}>Войти как гость</button>
            </form>
            <NoticeModal modal={modal} onClose={() => setModal(null)} />
        </>
    )
}