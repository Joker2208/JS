import { useState } from 'react'
import PostCard from '../components/PostCard'
import Modal from '../components/Modal'

const Posts = ({posts,loading,error}) => {
  const [selectedPost, setSelectedPost] = useState(null)

  if(loading === true){
    return <p>Loading...</p>
  }
  else if (error) {
    return <p>{error}</p>
  }
  return (
    <div>
      <h2>Posts</h2>
      {posts.map((post) => (
        <PostCard key={post.id} title={post.title} onClick={() => setSelectedPost(post)}>
          {post.body}
        </PostCard>
      ))}
      {selectedPost && (
        <Modal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  )
}

export default Posts