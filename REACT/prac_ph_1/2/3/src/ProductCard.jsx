import React from 'react'
import Card from './Card'

const ProductCard = ({name,price,onAdd,inStock}) => {
  return (
    <Card>
        <h2 style={{color : inStock ? "black" : "gray"}}>Product Name: {name}</h2>
        <p>Product Price: {price}</p>
        <button onClick={onAdd} disabled = {!inStock}>{inStock ? "Add to Cart" : "Out of Stock"}</button>
    </Card>
  )
}

export default ProductCard