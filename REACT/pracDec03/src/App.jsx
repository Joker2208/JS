import { useState } from 'react'
import './App.css'
import Student from './Student'

function App() {
  const data = [
    {
      id : 1,
      name : "Dipesh"
    },
    {
      id : 2,
      name : "Karan"
    },
    {
      id : 3,
      name : "Hulku"
    },
    {
      id : 4,
      name : "Sheru"
    },
    {
      id : 5,
      name : "Sandu"
    }
  ]

  const [status, setStatus] = useState([]);

  const toggle = (id) => {
    if(status.includes(id)){
      setStatus(status.filter((item) => (
        item !== id
      )))
    } else {
      setStatus([...status,id])
    }
  }
  return (
    <div>
      <p>Present: {status.length} out of {data.length}</p>
      {data.map((student) => (
        <Student 
        key = {student.id}
        name = {student.name}
        id = {student.id}
        isPresent = {status.includes(student.id)}
        onStat = {() => toggle(student.id)}
      />
      ))}
      <button onClick={() => setStatus([])}>Mark All Absent</button>

    </div>
  )
}

export default App
