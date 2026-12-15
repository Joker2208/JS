import React from 'react'
import { Link } from 'react-router'
import styles from './Navbar.module.css'

const Navbar = () => {
  return (
    <nav className={styles.nav}>
        <Link to="/" className={styles.link}>Home</Link> 
        <Link to="/about" className={styles.link}>About</Link>
        <Link to="/contact" className={styles.link}>Contact</Link>
    </nav>
  )
}

export default Navbar