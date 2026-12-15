import { useState } from 'react'
import './App.css'
import TaskForm from './TaskForm'
import TaskCard from './TaskCard'

function App() {

  const [tasks,setData] = useState([]);
  const addTask = (taskData) => {
    setData([...tasks,{...taskData, id : Date.now() ,done : false}]);
  }

  const taskDone = (id) => {
    setData(tasks.map((t) => t.id === id ? {...t, done : !t.done} : t));
  }
  const taskDelete = (id) => {
    setData(tasks.filter((t) => t.id !== id));
  }

  const total = tasks.length;
  const finished = tasks.filter((task) => task.done).length;
  const pending = total - finished;
  return (
  <div>
   <p>Total Tasks: {total}</p>
   <p>Finished: {finished}</p>
   <p>Pending: {pending}</p>
    <TaskForm onAddTask = {addTask}/>
    {tasks.length === 0 ? "No Tasks Yet" : tasks.map((item) => 
    <TaskCard key={item.id}
              title = {item.title}
              priority = {item.priority}
              category = {item.category}
              urgent = {item.urgent}
              done = {item.done}>
    <p>{item.notes}</p>
    <button onClick={() => taskDone(item.id)}>Done</button> <br />
    <button onClick={() => taskDelete(item.id)}>Delete</button>
    </TaskCard> )}
   </div>
  )
}

export default App
