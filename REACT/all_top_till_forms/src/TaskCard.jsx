import React from 'react'

const TaskCard = ({children,title,priority,category,done,urgent}) => {
  const cardColor = () => {
    if(priority === "High"){
      return "red"
    } else if (priority === "Medium") {
      return "yellow"
    } else {
      return "green"
    }
  }

  return (
    <div style={{border : "5px",borderStyle : "solid", borderColor : cardColor() , background : "pink", borderRadius : "5px", padding : "10px", color : "black"}}>
        <h2 style={{color : "black", textDecoration : done ? "line-through" : "none"}}>{title} {urgent && <span>Urgent</span>} 
        </h2> 
        <h3>Priority: {priority}</h3>
         <h3>Category: {category}</h3>  
        <span>{children}</span>
    </div>
  )
}

export default TaskCard