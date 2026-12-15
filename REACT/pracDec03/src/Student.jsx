import React from 'react'
import Card from './Card'

const Student = ({id,name,onStat,isPresent}) => {
  return (
    <Card>
        <h4>Student ID : {id}</h4>
        <h4>Student Name : {name}</h4>
        <button onClick={onStat}>{isPresent ? "Mark Absent" : "Mark Present"}</button>
        <h4 style={{color : isPresent ? "green" : "red"}}>{isPresent ? "Present" : "Absent"}</h4>
    </Card>
  )
}

export default Student