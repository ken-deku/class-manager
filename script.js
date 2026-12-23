/*
  Class Manager

  All the data lives in one object called "data":

  data = {
    students: [{ id: "1", name: "...", parent: "...", phone: "..." }],
    days: {
      "2026-12-19": {
        lesson: "Reading practice",
        records: { "1": { status: "present", homework: true } }
      }
    }
  }

  Every change follows the same steps: update data, save it, update the page.
*/

const STORAGE_KEY = "class-manager";

// ---------- Page elements ----------
const dateInput = document.querySelector("#class-date");
const lessonInput = document.querySelector("#lesson");
const searchInput = document.querySelector("#search");
const summary = document.querySelector("#summary");
const list = document.querySelector("#student-list");
const emptyMessage = document.querySelector("#empty");
const template = document.querySelector("#student-template");
const dialog = document.querySelector("#student-dialog");
const form = document.querySelector("#student-form");

// ---------- Dates ----------
// Turns a Date into "2026-12-19", the format the date input uses.
function toDateText(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Moves a date like "2026-12-19" forward or back by a number of days.
function moveDate(dateText, days) {
  const [year, month, day] = dateText.split("-").map(Number);
  return toDateText(new Date(year, month - 1, day + days));
}

// Today if it is Saturday or Sunday, otherwise the last Sunday.
function latestClassDay() {
  const today = new Date();
  const weekday = today.getDay(); // 0 is Sunday, 6 is Saturday
  const daysBack = weekday === 6 ? 0 : weekday;
  return moveDate(toDateText(today), -daysBack);
}

// ---------- Saving and loading ----------
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    alert("This browser could not save your changes.");
  }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.students && saved.days) return saved;
  } catch (error) {
    console.warn("Could not read the saved class.", error);
  }
  return makeSampleClass(); // first visit
}

// Made-up students, so a first-time visitor has something to try.
function makeSampleClass() {
  const students = [
    { id: "1", name: "Amira Hassan", parent: "Layla Hassan", phone: "404-555-0101" },
    { id: "2", name: "Daniel Brooks", parent: "Renee Brooks", phone: "404-555-0102" },
    { id: "3", name: "Grace Kim", parent: "Joon Kim", phone: "404-555-0103" },
    { id: "4", name: "Mateo Rivera", parent: "Elena Rivera", phone: "404-555-0104" },
    { id: "5", name: "Priya Nair", parent: "Anil Nair", phone: "404-555-0105" },
    { id: "6", name: "Yusuf Ali", parent: "Hodan Ali", phone: "404-555-0106" },
  ];
  const lessons = ["Fractions on a number line", "Adding fractions", "Review and short quiz"];
  // One row per week, one letter per student: p = present, l = late, a = absent
  const marks = ["ppplpp", "papppl", "pppapp"];
  const names = { p: "present", l: "late", a: "absent" };

  const days = {};
  marks.forEach((row, week) => {
    const records = {};
    students.forEach((student, i) => {
      const status = names[row[i]];
      records[student.id] = { status: status, homework: status === "present" };
    });
    const date = moveDate(latestClassDay(), -7 * (marks.length - week));
    days[date] = { lesson: lessons[week], records: records };
  });

  return { students: students, days: days };
}

// ---------- Reading the data ----------
// Returns the chosen day, creating it the first time it is needed.
function currentDay() {
  const date = dateInput.value;
  if (!data.days[date]) data.days[date] = { lesson: "", records: {} };
  return data.days[date];
}

function getRecord(studentId) {
  const day = currentDay();
  if (!day.records[studentId]) day.records[studentId] = { status: "", homework: false };
  return day.records[studentId];
}

// Counts the days a student came, out of the days they were marked.
function attendanceText(studentId) {
  let came = 0;
  let marked = 0;
  for (const day of Object.values(data.days)) {
    const record = day.records[studentId];
    if (!record || !record.status) continue;
    marked++;
    if (record.status !== "absent") came++;
  }
  return marked === 0 ? "Not marked yet" : `Came ${came} of ${marked}`;
}

// ---------- Updating the page ----------
function showSummary() {
  const counts = { present: 0, late: 0, absent: 0, unmarked: 0 };
  for (const student of data.students) {
    counts[getRecord(student.id).status || "unmarked"]++;
  }
  summary.textContent =
    `${counts.present} present, ${counts.late} late, ` +
    `${counts.absent} absent, ${counts.unmarked} not marked`;
}

function makeStudentRow(student) {
  const row = template.content.cloneNode(true).querySelector(".student");
  const record = getRecord(student.id);
  const attended = row.querySelector(".attended");
  const homework = row.querySelector(".homework input");
  const removeButton = row.querySelector(".remove");

  row.querySelector(".name").textContent = student.name;
  row.querySelector(".parent").textContent = `${student.parent}, ${student.phone}`;
  row.querySelector("legend").textContent = `Attendance for ${student.name}`;
  attended.textContent = attendanceText(student.id);

  row.querySelectorAll(".status input").forEach((radio) => {
    radio.name = `status-${student.id}`; // groups this student's three choices
    radio.checked = radio.value === record.status;
    radio.addEventListener("change", () => {
      record.status = radio.value;
      save();
      attended.textContent = attendanceText(student.id);
      showSummary();
    });
  });

  homework.checked = record.homework;
  homework.setAttribute("aria-label", `Homework done by ${student.name}`);
  homework.addEventListener("change", () => {
    record.homework = homework.checked;
    save();
  });

  removeButton.setAttribute("aria-label", `Remove ${student.name}`);
  removeButton.addEventListener("click", () => removeStudent(student));

  return row;
}

function render() {
  const search = searchInput.value.trim().toLowerCase();
  const matches = data.students
    .filter((student) => student.name.toLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name));

  list.replaceChildren(...matches.map(makeStudentRow));
  lessonInput.value = currentDay().lesson;
  showSummary();

  emptyMessage.hidden = matches.length > 0;
  emptyMessage.textContent =
    data.students.length === 0
      ? "No students yet. Use Add student to start your class."
      : "No student matches that search.";
}

// ---------- Actions ----------
function removeStudent(student) {
  if (!confirm(`Remove ${student.name} and all their records?`)) return;
  data.students = data.students.filter((s) => s.id !== student.id);
  for (const day of Object.values(data.days)) delete day.records[student.id];
  save();
  render();
}

function closeDialog() {
  form.reset();
  dialog.close();
}

form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  const fields = new FormData(form);
  const student = {
    id: String(Date.now()),
    name: fields.get("name").trim(),
    parent: fields.get("parent").trim(),
    phone: fields.get("phone").trim(),
  };
  if (!student.name || !student.parent || !student.phone) {
    alert("Fill in all three boxes.");
    return;
  }
  data.students.push(student);
  save();
  searchInput.value = "";
  closeDialog();
  render();
});

document.querySelector("#add-button").addEventListener("click", () => dialog.showModal());
document.querySelector("#cancel-button").addEventListener("click", closeDialog);

document.querySelector("#prev-week").addEventListener("click", () => {
  dateInput.value = moveDate(dateInput.value, -7);
  render();
});

document.querySelector("#next-week").addEventListener("click", () => {
  dateInput.value = moveDate(dateInput.value, 7);
  render();
});

dateInput.addEventListener("change", () => {
  if (!dateInput.value) dateInput.value = latestClassDay(); // the date was cleared
  render();
});

lessonInput.addEventListener("input", () => {
  currentDay().lesson = lessonInput.value;
  save();
});

searchInput.addEventListener("input", render);

document.querySelector("#all-present").addEventListener("click", () => {
  for (const student of data.students) {
    const record = getRecord(student.id);
    if (!record.status) record.status = "present";
  }
  save();
  render();
});

document.querySelector("#load-sample").addEventListener("click", () => {
  if (data.students.length > 0 && !confirm("Replace your class with the sample class?")) return;
  data = makeSampleClass();
  save();
  render();
});

document.querySelector("#clear-all").addEventListener("click", () => {
  if (!confirm("Delete every student, lesson and record?")) return;
  data = { students: [], days: {} };
  save();
  render();
});

// ---------- Start ----------
let data = load();
dateInput.value = latestClassDay();
render();
