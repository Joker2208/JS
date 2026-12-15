
const ProductCard = ({name,category,price,children}) => {
  return (
    <div>
        <h2>Name: {name}</h2>
        <p>Category: {category}</p>
        <p>Price: {price}</p>
        {children}
    </div>
  )
}

export default ProductCard

export const LuxuryPros = ({prod_name,prod_category,prod_price}) => {
    return (
        <div>
            <h2>Name: {prod_name}</h2>
            <p>Category: {prod_category}</p>
            <p>Price: {prod_price}</p>
        </div>
    )
}