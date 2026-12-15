import { useState , useEffect } from 'react'
import { Routes , Route } from 'react-router-dom'
import {Home , About , Posts, AddPost} from './pages'
import Navbar from './components/Navbar'
import NotFound from './components/NotFound'

function App() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect (() => {
    fetch("https://jsonplaceholder.typicode.com/posts?_limit=12")
    .then((response) => {
      if(!response.ok){
        throw new Error("Server Error");
      } else {
        return response.json();
      }
    })
    .then((data) => {
      setPosts(data);
      setLoading(false);
    })
    .catch ((err) => {
      setError(err.message);
      setLoading(false)
    })
  },[])

  const handleAddPost = (newPost) => {
    setPosts([...posts,newPost])
  }
  return (
    <div>
      <Navbar />
        <Routes>
          <Route path='/' element={<Home/>} />
          <Route path='/About' element={<About />} />
          <Route path='/Posts' element={<Posts posts={posts} loading={loading} error = {error}/>} />
          <Route path='/AddPost' element={<AddPost onAddPost={handleAddPost} />} />
          <Route path='/*' element={<NotFound/>} />
        </Routes>
        
    </div>
  )
}

export default App
