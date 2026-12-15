import React from 'react'
import { useState } from 'react'

const FruitBasket = () => {
    const [fruits,setFruits] = useState(["Apple","Mango","Grapes"])
    const count = fruits.length
  return (
    <div>
        <h4>Total Fruits: {count}</h4>
        <ul>
        {fruits.map((fruit) => (
        <li key = {fruit}>{fruit}</li>
    ))}
        </ul>

        <button onClick={() => setFruits([...fruits,"Chikoo"])}>Add Chikoo</button>
        <button onClick={() => setFruits([])}>Clear</button>
    </div>
  );
}

export default FruitBasket