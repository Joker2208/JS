import { useState } from 'react'

const Registration = ({onAdd}) => {
    const [form ,  setForm] = useState(
        {fName : "" , email : "" , cities : "city" , status : "standard" , msg : "" , terms : false },
        )

    const handleChange = (e) => {
        setForm({... form, [e.target.name] : e.target.type === "checkbox" ? e.target.checked : e.target.value})
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        onAdd(form);
        setForm({fName : "" , email : "" , cities : "city" , status : "standard" , msg : "" , terms : false})
    }
  return (
    <div>
        <form onSubmit={handleSubmit}>
            Full Name: <input type="text" 
            name='fName'
            value={form.fName}
            onChange={handleChange}
            placeholder='Enter your full name' /> <br /> 

            Email: <input type='text' 
            name='email' 
            value={form.email}
            onChange={handleChange}
            placeholder='Enter your email'/> <br />

            <select name='cities' 
            value={form.cities} 
            onChange={handleChange}>
                <option value="city">Select City</option>
                <option value="Surat">Surat</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Kolkata">Kolkata</option>
            </select> <br />

            <label>
                <input 
                type="radio"
                name="status" 
                value="standard"
                checked={form.status === "standard"}
                onChange={handleChange}
                />Standard <br />
            </label>

            <label>
                <input 
                type="radio" 
                name='status'
                value="vip"
                checked={form.status === "vip"}
                onChange={handleChange}
                /> VIP <br />
            </label> <br />

            <textarea name="msg" 
            value={form.msg}
            onChange={handleChange}
            placeholder='Message to Organizer'></textarea> <br />

            <label>
                <input 
                type="checkbox" 
                name='terms'
                checked={form.terms}
                onChange={handleChange}
                /> "I agree to the terms"
            </label>
            <br />
            <button type='submit' disabled = {!form.terms} >Submit Form</button>
        </form>
    </div>
  )
}

export default Registration