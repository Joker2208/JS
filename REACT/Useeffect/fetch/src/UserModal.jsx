import React from 'react'
import {createPortal} from 'react-dom'

const UserModal = ({user, onClose}) => {
  return (
    createPortal(
        <div>
        User Name : {user.name} <br />
        Email : {user.email} <br />
        Phone No. : {user.phone} <br />
        City : {user.address.city} <br />
        <button onClick={onClose}>Close</button>
    </div>,
    document.body
    )
  )
}

export default UserModal