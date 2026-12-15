import { Link } from 'react-router-dom'
import styles from './Navbar.module.css'

const Navbar = () => {
  return (
    <nav className={styles.nav}>
        <h2 className={styles.logo}>Blog Hub</h2>
        <Link to="/" className={styles.link}>Home | </Link>
        <Link to="/About" className={styles.link}>About |</Link>
        <Link to="/AddPost" className={styles.link}>Add Post |</Link> 
        <Link to="/Posts" className={styles.link}>Posts</Link> 
    </nav>
  )
}

export default Navbar