import React from 'react'

const Card = ({children}) => {
  return (
    <div style={{border : "2px" ,  borderColor : "black" ,  borderStyle : "solid" , padding : "80px", background : "beige"}}>
        {children}
    </div>
  )
}

export default Card