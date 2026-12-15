
const StudentCard = ({stdName,stdMarks,stdCity,children}) => {
    let percentage = (stdMarks / 500) * 100;

    let result = () => {
        if(percentage >= 40 ){
            return "Pass"
        } else {
            return "Fail"
        }
    }
    let grade = result();

    let rank = () => {
        if(percentage >= 90){
            return "Topper"
        }
    }

    let badge = rank();

    return (
        <div className="student-card">
            <h2>Name: {stdName.toUpperCase()}</h2>
            <p>Total Marks: {stdMarks}</p>
            <p>City: {stdCity}</p>
            <p style={{color : "red", fontStyle : "italic"}}>Percentage : {percentage.toFixed(2)}%</p>
            <p>Grade: {grade}</p>
            <h3>{badge}</h3>
            {children}
        </div>
    )
}

export default StudentCard

