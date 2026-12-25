import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Products from './pages/Products'
import ProductForm from './pages/ProductForm'
import Orders from './pages/Orders'
import OrderForm from './pages/OrderForm'
import './Extra.css'

function PrivateRoute({ children, roles }) {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')
  if (!token) return <Navigate to="/login" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/products" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/new" element={<PrivateRoute roles={['1']}><ProductForm /></PrivateRoute>} />
        <Route path="/products/:article" element={<PrivateRoute roles={['1']}><ProductForm /></PrivateRoute>} />
        <Route path="/orders" element={<PrivateRoute roles={['1', '2']}><Orders /></PrivateRoute>} />
        <Route path="/orders/new" element={<PrivateRoute roles={['1']}><OrderForm /></PrivateRoute>} />
        <Route path="/orders/:orderNumber" element={<PrivateRoute roles={['1']}><OrderForm /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}