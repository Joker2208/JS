
import './App.css'

function Student () {

  const name = "karan"
  const isPresent = true 
  const maths = 89
  const science = 70
  const english = 85
  const imgLink = "https://picsum.photos/150"

  const card = {
    border: "2px solid gray",
    padding: "20px",
    width: "250px",
    borderRadius: "10px",
    background: "white",
    color: "black"
  }

  const totalMarks = 
  300;
  const obtained = maths + science + english;
  const percentage = (obtained / totalMarks)  * 100;

  return (
    <>
      <div style={card}>
      <img src = {imgLink} alt="" />
      <h2 className = "stdName">{name.toUpperCase()}</h2>
      <p>Maths: {maths}</p>
      <p>Science: {science}</p>
      <p>English: {english}</p>
      <p>Attendance: {isPresent}</p>
      <h5>Total Marks: {obtained}</h5>
      <h4>Percentage: {percentage.toFixed(2)}</h4>
      </div>

    </>  

  )

}

export default Student
