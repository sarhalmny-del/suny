
fetch("http://localhost:3000/api/development-analysis", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    age: "3 years",
    motor: "Can run and jump",
    language: "Uses short sentences",
    social: "Plays with other children",
    cognitive: "Recognizes colors",
    interests: "Drawing",
    previousProgress: "No previous records"
  })
})
.then(response => response.json())
.then(data => console.log(data))
.catch(error => console.error(error));
