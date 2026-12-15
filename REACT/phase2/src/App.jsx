import './App.css'
import ProductCard from './ProductCard'
import { LuxuryPros } from './ProductCard'

function App() {

  return (
    <div>
         <ProductCard 
      name = "Air Jordan's"
      category = "Shoes"
      price = {8999}
    >
      
      <p>Limited Stock</p>
      <button>Buy Now</button>
      </ProductCard>

     <ProductCard 
      name = "Marshall"
      category = "Speakers"
      price = {18999}
    />

     <ProductCard 
      name = "Hermes"
      category = "Bags"
      price = {89999}
    />
      <ChildrenEx />
    </div> 
  )
}
export default App

function ChildrenEx() {

  return (
    <div>
        <LuxuryPros 
        prod_name = "Philip Patek"
        prod_category = "Watch"
        prod_price = {555000}
        />

        <LuxuryPros 
        prod_name = "Louis Vuitton"
        prod_category = "Clothing"
        prod_price = {55500}
        />

        <LuxuryPros 
        prod_name = "Rolls Royce"
        prod_category = "Watch"
        prod_price = {5550000}
        />
    </div>
  )
}

