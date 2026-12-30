const express = require("express");
const app = express();
const PORT = 3000;
let nextId = 3;
app.use(express.json());

const emp = [{
    id : 1,
    name : "Alex",
    role : "SDE"
},
{
    id : 2,
    name : "Aron",
    role : "FDE"
}];

app.get("/employees",(req,res) => {
    res.json(emp);
});

app.post("/employees",(req,res) => {
    const {name, role} = req.body ?? {};
    if(!name || typeof name !== "string" || !name.trim() || typeof role !== "string" || !role.trim()){
        return res.status(400).json({message: "Name and Role required."});
    }
    const newEmp = {
        id: nextId++,
        name: name.trim(),
        role: role.trim()
    };
    emp.push(newEmp);
    res.status(200).json(newEmp);
});

app.listen(PORT, () =>{
    console.log("My first Server");
});

