import styles from './PostCard.module.css'

const PostCard = ({title,children, onClick}) => {
  return (
    <div className={styles.card} onClick={onClick}>
        <h3 className={styles.title}>{title}</h3>
        {children}
    </div>
  )
}

export default PostCard