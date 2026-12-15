import { useState } from 'react'
import './App.css'
import Registration from './Resgistration'

function App() {

  const [data,newData] = useState ([])

  function addRegistration(formData) {
   newData([... data,formData])
}

  return (
   <div>
    <Registration onAdd={addRegistration} />
    {data.length === 0 ? "No Registrations yet" : data.map((item,index) => <p key={index}>
      {item.fName} - {item.cities} - {item.status}
    </p>)}
   </div>
  )
}

export default App
