import React from 'react'
import { useState } from 'react'
import { useEffect } from 'react';
import { lazy } from 'react';
import { Suspense } from 'react';

const UserModal = lazy(() => import('./UserModal'))

const UserList = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedUser, setSelected] = useState(null)

    useEffect (() => {
        fetch("https://jsonplaceholder.typicode.com/users")
        .then((response) => {
            if(!response.ok) {
                throw new Error("Server Error")
            }
            return response.json()
        })
        .then((data) => {
            setUsers(data);
            setLoading(false)
        })
        .catch((err) => {
             setError(err.message);
             setLoading(false);
        });         
    },[]);

    useEffect (() => {
        document.title = `Users (${users.length})`
    },[users]);

    useEffect (() => {
        const handleClick = (event) => {
            if(event.key === "Escape"){
                setSelected(null)
            }
        }
        document.addEventListener("keydown",handleClick);
        return () => (document.removeEventListener("keydown",handleClick))
    },[]);

    console.log(selectedUser)
    if(loading === true){
        return <p>Loading...</p>
    } else if(error) {
        return<p>{error}</p>
    } 

  return (
    <div>
        <ol>
        {users.map((data) => (
            <li key={data.id} onClick={() => {setSelected(data)}}>{data.name}</li>
        ))}
    </ol>

    {   
    selectedUser &&
    <Suspense fallback={<p>Loading...</p>}>
        <UserModal user = {selectedUser} onClose={() => {
        setSelected(null); 
            }}>
    </UserModal>
    </Suspense>
    }
    </div>

  )
}

export default UserList