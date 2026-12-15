import { useState } from "react"
import { useNavigate } from "react-router-dom"

const AddPost = ({onAddPost}) => {
  const [addPost, setAddPost] = useState(
    {
      title: "",
      category: "Tech",
      type: "Article",
      body: "",
      featured: false
    })

  const handleChange = (e) => {
    setAddPost({ ...addPost, [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value })
  }

  const navigate = useNavigate()
  navigate('/Posts')
  const handleSubmit = (e) => {
    e.preventDefault()
    onAddPost(addPost)
    setAddPost({
      title: "",
      category: "Tech",
      type: "Article",
      body: "",
      featured: false
    })
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <label> Title:
          <input type="text"
            name="title"
            value={addPost.title}
            onChange={handleChange}
            placeholder="Enter your title"
          />
        </label> <br />

        <label>Category</label> <br />
        <select name="category"
          value={addPost.category}
          onChange={handleChange}>
          <option value="Tech">Tech</option>
          <option value="Food">Food</option>
          <option value="Travel">Travel</option>
        </select> <br />

        <label>
          <input type="radio"
            name="type"
            value="Article"
            checked={addPost.type === "Article"}
            onChange={handleChange} /> Article<br />
        </label>

        <label>
          <input type="radio"
            name="type"
            value="Story"
            checked={addPost.type === "Story"}
            onChange={handleChange} />Story <br />
        </label>

        <textarea name="body"
          value={addPost.body}
          onChange={handleChange}>
        </textarea> <br />

        <label>
          <input type="checkbox"
            name="featured"
            checked={addPost.featured}
            onChange={handleChange} /> Featured
        </label> <br />

        <button type="submit" disabled={!addPost.title}>Submit</button>
      </form>
    </div>
  )
}

export default AddPost