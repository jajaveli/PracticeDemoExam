import { useState, useEffect } from 'react'
import './ProductCard.css'
import defaultImage from '../assets/picture.png'

export default function ProductCard({ product, onClick }) {
    const { 
        name, 
        description, 
        price, 
        category, 
        producer, 
        supplier, 
        unit, 
        discount, 
        amount, 
        image 
    } = product
    const [imageFailed, setImageFailed] = useState(false)
    const imageUrl = image ? `/api/images/${image}` : null
    const src = !imageUrl || imageFailed ? defaultImage : imageUrl

    useEffect(() => { setImageFailed(false) }, [imageUrl])

    const handleError = (e) => {
        if (e.currentTarget.src === new URL(defaultImage, window.location.href).href) {
            e.currentTarget.onerror = null
            return
        }
        setImageFailed(true)
    }

    const numPrice = Number(price)
    const numDiscount = Number(discount)
    const finalPrice = numDiscount > 0 ? numPrice * (1 - numDiscount / 100) : null

    return (
        <div
            className={`product-card ${numDiscount > 15 ? 'discount' : ''} ${Number(amount) <= 0 ? 'notEnough' : ''} ${onClick ? 'editable' : ''}`}
            onClick={onClick}
        >
            <div className="product-image">
                <img src={src} alt={name} onError={handleError} />
            </div>
            <div className="product-details">
                <p style={{ fontWeight: 'bold' }}>{category} | {name}</p>
                <p>Описание товара: {description}</p>
                <p>Производитель: {producer}</p>
                <p>Поставщик: {supplier}</p>
                {finalPrice !== null ? (
                    <span>
                        Цена: <span className="row-price">{numPrice.toFixed(2)}</span>{' '}
                        <span>{finalPrice.toFixed(2)}</span>
                    </span>
                ) : (
                    <p>Цена: {numPrice.toFixed(2)}</p>
                )}
                <p>Единица измерения: {unit}</p>
                <p>Количество на складе: {amount}</p>
            </div>
            <div className="product-discount">
                {numDiscount > 0 ? (
                    <>
                        <label>Действующая скидка</label>
                        <p>{numDiscount}%</p>
                    </>
                ) : (
                    <label>Действующей скидки нет</label>
                )}
            </div>
        </div>
    )
}