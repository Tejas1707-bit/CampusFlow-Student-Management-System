
function StudentCard({student,onEdit,onDelete}) {
    return (
        <div>
            <h3>{student.name}</h3>
            <p>Age: {student.age}</p>
            <p>Course: {student.course}</p>
            <button onClick={()=>onEdit(student.id)}>
                Edit
            </button>
            <button onClick={()=>onDelete(student.id)}>
                Delete Student
                </button>
        </div>
    );
}

export default StudentCard;