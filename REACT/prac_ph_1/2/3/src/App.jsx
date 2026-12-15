import { useState } from 'react'
import './App.css'
import ProductCard from './ProductCard'

function App() {
  const data = [
    { 
    id : 1,
    name : "Coffee",
    price : 599,
    inStock : true
  },
    {
      id: 2, 
      name: "Pen", 
      price: 10, 
      inStock: false 
    },
    { 
      id: 3, 
      name: "Bag", 
      price: 500, 
      inStock: true 
    }
  ]

  const [cart,setCart] = useState([])
  const count = cart.length
  const total  = cart.reduce((sum,item) => sum + item.price,0)


  return (
   <div>
    {data.map((product) => (
      <ProductCard 
        key = {product.id}
        name = {product.name}
        price = {product.price}
        inStock = {product.inStock}
        onAdd = {() => setCart([...cart,product])}
      />   
      ))}
      <p>Items in Cart : {count}</p>
      <p>Items Total : {total}</p>

      {count === 0 ? <p>Cart is Empty</p> : 
      <ul>
        {cart.map((item, index) => (<li key = {index}> {item.name}</li>))}
      </ul> 
      }
      <button onClick={() => setCart([])}>Clear Cart</button>
   </div>
  )
}

export default App
