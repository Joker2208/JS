import React, { useState } from 'react'

const TaskForm = ({onAddTask}) => {
    const [task, setTask] = useState(
        {title : "" , priority : "priority" , category : "Work" , urgent : false , notes : ""}
    )

    const handleChange = (e) => {
        setTask({... task, [e.target.name] : e.target.type === "checkbox" ? e.target.checked : e.target.value })
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        onAddTask(task)
        setTask({title : "" , priority : "priority" , category : "Work" , urgent : false , notes : ""})
    }

  return (
    <div>
        <form onSubmit={handleSubmit}>
            Title : <input type="text" 
            name='title'
            value = {task.title }
            onChange={handleChange}
            /> <br />

            <select name='priority'
            value={task.priority}
            onChange={handleChange}>
                <option value="priority">Priority</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
            </select> <br /> <br />

            Category

            <label>
                 <br />
                <input type="radio"
                name='category'
                value="Work" 
                checked={task.category === "Work"}
                onChange={handleChange}
            /> Work <br />
            </label> 

            <label>
                <input type="radio" 
                name='category'
                value="Personal"
                checked={task.category === "Personal"}
                onChange={handleChange}
                /> Personal
            </label> <br />

            <textarea name="notes" 
            value={task.notes}
            onChange={handleChange}
            placeholder='Leave notes here.'>
            </textarea> <br />

            <label>
                <input type="checkbox"
                name='urgent' 
                checked={task.urgent}
                onChange={handleChange}/> Urgent
            </label> <br />

            <button type='submit' disabled = {!task.title.trim()}>Submit</button>
        </form>
    </div>
  )
}

export default TaskForm