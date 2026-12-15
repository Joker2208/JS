const Card = ({children}) => {
  return (
    <div style={{border : "2px" , borderColor : "black" , borderStyle : "solid" , background : "beige" , borderRadius : "10px" , padding : "20px"}}>
        {children}
    </div>
  )
}

export default Card