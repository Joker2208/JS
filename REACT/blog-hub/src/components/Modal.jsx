import {createPortal} from 'react-dom'
import styles from './Modal.module.css'

const Modal = ({post, onClose}) => {
  return (
    createPortal(
        <div className={styles.overlay}>
           <div className={styles.box}>
            <h2>Title : {post.title} </h2>
            <p>{post.body}</p>
            <button onClick={() => onClose()}>Close</button>
           </div>
        </div>,
        document.body
    )
    
  )
}

export default Modal