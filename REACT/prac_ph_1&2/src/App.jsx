import './App.css'
import StudentCard from './StudentCard'

function App() {

  return (
      <div>
        <StudentCard 
          stdName = "Dipesh"
          stdMarks = {450}
          stdCity = "Surat"
        >
          <button>Scholarship Eligible</button>
        </StudentCard>

        <StudentCard 
          stdName = "Karan"
          stdMarks = {360}
          stdCity = "Surat"
        />

        <StudentCard 
          stdName = "Kiran"
          stdMarks = {195}
          stdCity = "Surat"
        />

        <StudentCard 
          stdName = "Divine"
          stdMarks = {220}
          stdCity = "Surat"
        >
         <p>Need more study.</p>
          </StudentCard> 
      </div>
  
  )
}

export default App
