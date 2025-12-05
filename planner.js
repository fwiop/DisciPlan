// === planner.js ===

let currentCategory = "all";
let currentDate = new Date();
let originalDate = new Date();
let dailyData = JSON.parse(localStorage.getItem("dailyPlannerData")) || {};

// سازگاری با داده‌های قدیمی
if (localStorage.getItem("plannerData")) {
  const old = JSON.parse(localStorage.getItem("plannerData")) || { medicine: [], study: [], other: [] };
  const oldDone = JSON.parse(localStorage.getItem("doneTasks")) || [];
  const todayKey = formatDate(currentDate);
  dailyData[todayKey] = {
    medicine: old.medicine || [],
    study: old.study || [],
    other: old.other || [],
    done: oldDone.map(item => typeof item === 'string' 
      ? { text: item, fromCategory: "other", timestamp: Date.now() }
      : item
    )
  };
  localStorage.removeItem("plannerData");
  localStorage.removeItem("doneTasks");
  saveData();
}

let beepAudio = document.getElementById("beep-audio");
let deleteAudio = document.getElementById("delete-audio");

function playSound(audioEl) {
  if (!audioEl) return;
  const clone = audioEl.cloneNode();
  clone.currentTime = 0;
  clone.play().catch(e => console.log("Audio play prevented:", e));
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

function fullDateLabel(date) {
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
  return new Intl.DateTimeFormat('fa-IR', options).format(date);
}

function saveData() {
  localStorage.setItem("dailyPlannerData", JSON.stringify(dailyData));
}

function updateTodayButtonVisibility() {
  const todayBtn = document.getElementById("today-btn");
  const isToday = currentDate.toDateString() === originalDate.toDateString();
  const calendarOpen = !document.getElementById("calendar-panel").classList.contains("hidden");
  todayBtn.classList.toggle("hidden", isToday && !calendarOpen);
}

function setDate(date) {
  currentDate = new Date(date);
  document.getElementById("date-display").innerText = fullDateLabel(currentDate);
  setCategory("all");
  updateTodayButtonVisibility();
}

// ✅ تابع جدید: تبدیل کلید انگلیسی به نمایش فارسی
function getCategoryLabel(cat) {
  const labels = {
    all: "کل برنامه‌ها",
    medicine: "مراقبت شخصی",
    study: "مطالعه",
    other: "کارهای روزمره"
  };
  return labels[cat] || cat;
}

function setCategory(cat) {
  currentCategory = cat;
  const title = document.getElementById("category-title");
  title.innerText = getCategoryLabel(cat);
  renderTasks();
}

function ensureDateExists(dateKey) {
  if (!dailyData[dateKey]) {
    dailyData[dateKey] = {
      medicine: [], study: [], other: [], done: []
    };
  }
}

function addTask() {
  const input = document.getElementById("task-input");
  const text = input.value.trim();
  if (text === "") return;

  if (currentCategory === "all") {
    alert("برای افزودن، یک دسته انتخاب کن");
    return;
  }

  const key = formatDate(currentDate);
  ensureDateExists(key);
  dailyData[key][currentCategory].push(text);
  input.value = "";
  saveData();
  renderTasks();
}

// ✅ افزودن کار با Enter (فقط دسکتاپ)
document.getElementById("task-input").addEventListener("keydown", (e) => {
  // فقط در دسکتاپ (عرض > 768px) اجازه بده
  if (e.key === "Enter" && window.innerWidth > 768) {
    e.preventDefault();
    addTask();
  }
});

function deleteTask(cat, index) {
  const el = event.target.closest('.task-box');
  if (el) el.classList.add('fade-out');
  setTimeout(() => {
    const key = formatDate(currentDate);
    dailyData[key][cat].splice(index, 1);
    saveData();
    playSound(deleteAudio || beepAudio);
    renderTasks();
  }, 300);
}

function deleteDone(index) {
  const el = event.target.closest('.completed');
  if (el) el.classList.add('fade-out');
  setTimeout(() => {
    const key = formatDate(currentDate);
    dailyData[key].done.splice(index, 1);
    saveData();
    playSound(deleteAudio || beepAudio);
    renderDone();
  }, 300);
}

function undoDone(index) {
  const key = formatDate(currentDate);
  const item = dailyData[key].done[index];
  dailyData[key][item.fromCategory].push(item.text);
  dailyData[key].done.splice(index, 1);
  saveData();
  playSound(beepAudio);
  renderDone();
  renderTasks();
}

function completeTask(cat, index) {
  const key = formatDate(currentDate);
  const task = dailyData[key][cat][index];
  dailyData[key][cat].splice(index, 1);
  dailyData[key].done.push({
    text: task,
    fromCategory: cat,
    timestamp: Date.now()
  });
  saveData();
  playSound(beepAudio);
  renderTasks();
  renderDone();
}

function renderTasks() {
  const list = document.getElementById("task-list");
  list.innerHTML = "";

  const key = formatDate(currentDate);
  ensureDateExists(key);
  let show = [];
  if (currentCategory === "all") {
    for (let cat in dailyData[key]) {
      if (cat === "done") continue;
      dailyData[key][cat].forEach((text, i) => show.push({ text, cat, i }));
    }
  } else {
    dailyData[key][currentCategory].forEach((text, i) => show.push({ text, cat: currentCategory, i }));
  }

  show.forEach(item => {
    const box = document.createElement("div");
    box.className = "task-box flex justify-between items-center";
    // ✅ نمایش نام فارسی در لیست کارها هم (اختیاری — ولی برای consistency)
    const catLabel = getCategoryLabel(item.cat);
    box.innerHTML = `
      <span class="font-medium">${item.text}</span>
      <div class="flex gap-2">
        <button onclick="completeTask('${item.cat}', ${item.i})" class="text-green-500 hover:text-green-700 text-lg">✔</button>
        <button onclick="deleteTask('${item.cat}', ${item.i})" class="text-red-500 hover:text-red-700 text-lg">🗑</button>
      </div>
    `;
    box.classList.add("rounded-xl", "px-3", "py-2");
    list.appendChild(box);
  });
}

function renderDone() {
  const done = document.getElementById("done-list");
  done.innerHTML = "";

  const key = formatDate(currentDate);
  ensureDateExists(key);

  dailyData[key].done.forEach((item, i) => {
    const d = document.createElement("div");
    d.className = "completed flex items-center justify-between rounded-xl px-3 py-2";
    // ✅ نمایش دسته با نام فارسی در لیست انجام‌شده‌ها
    const fromLabel = getCategoryLabel(item.fromCategory);
    d.innerHTML = `
      <div class="flex items-center gap-2">
        <span>✅</span>
        <span class="font-medium">${item.text} 
          <span class="text-xs opacity-70">(${fromLabel})</span>
        </span>
      </div>
      <div class="flex gap-2">
        <button onclick="undoDone(${i})" class="text-blue-400 hover:text-blue-300 text-lg">↺</button>
        <button onclick="deleteDone(${i})" class="text-red-500 hover:text-red-700 text-lg">🗑</button>
      </div>
    `;
    done.appendChild(d);
  });
}

// ========== تقویم ==========
function toggleCalendar() {
  const panel = document.getElementById("calendar-panel");
  const mainContent = document.getElementById("main-content");
  panel.classList.toggle("hidden");
  mainContent.classList.toggle("hidden", !panel.classList.contains("hidden"));
  updateTodayButtonVisibility();
  if (!panel.classList.contains("hidden")) {
    renderCalendar();
  }
}

function renderCalendar() {
  const today = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  document.getElementById("month-year").innerText = new Intl.DateTimeFormat('fa-IR', { month: 'long', year: 'numeric' }).format(currentDate);

  const grid = document.getElementById("calendar-grid");
  grid.innerHTML = '';

  const weekdays = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  weekdays.forEach(day => {
    const head = document.createElement("div");
    head.className = "font-bold py-2 text-gray-700 dark:text-gray-300";
    head.innerText = day;
    grid.appendChild(head);
  });

  const firstDay = new Date(year, month, 1);
  const startDay = (firstDay.getDay() + 1) % 7;

  for (let i = 0; i < startDay; i++) {
    grid.appendChild(document.createElement("div"));
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const dateKey = formatDate(date);
    const hasData = dailyData[dateKey] && 
      (dailyData[dateKey].medicine.length || dailyData[dateKey].study.length || 
       dailyData[dateKey].other.length || dailyData[dateKey].done.length);

    const cell = document.createElement("div");
    cell.className = "p-2 rounded-lg cursor-pointer text-sm h-14 flex flex-col items-center justify-center transition " +
      (date.toDateString() === today.toDateString() ? "bg-purple-100 dark:bg-purple-900/50 font-bold" : "hover:bg-gray-100 dark:hover:bg-gray-700") +
      (date.toDateString() === currentDate.toDateString() ? " ring-2 ring-purple-500" : "");

    cell.innerHTML = `
      <span class="${hasData ? 'text-indigo-700 dark:text-indigo-300 font-medium' : ''}">${day}</span>
      ${hasData ? '<span class="text-xs mt-0.5 px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/50 rounded-full">✓</span>' : ''}
    `;

    cell.onclick = () => {
      setDate(date);
      toggleCalendar();
    };

    grid.appendChild(cell);
  }
}

function changeMonth(delta) {
  currentDate.setMonth(currentDate.getMonth() + delta);
  renderCalendar();
}

// ========== بازگشت به امروز ==========
function goToToday() {
  setDate(originalDate);
  toggleCalendar();
}

// ========== منوی موبایل ==========
function openMobileMenu() {
  const menu = document.getElementById("mobile-menu");
  menu.classList.add("active");
  const content = document.getElementById("mobile-menu-content");
  if (document.body.classList.contains("dark-mode")) {
    content.classList.add("dark-mode");
  }
}

function closeMobileMenu() {
  document.getElementById("mobile-menu").classList.remove("active");
}

document.getElementById("menu-btn").onclick = openMobileMenu;
document.getElementById("mobile-menu-overlay").onclick = closeMobileMenu;

// ========== Dark Mode ==========
function toggleDark() {
  const body = document.getElementById("body");
  const container = document.getElementById("container-box");
  const icon = document.getElementById("dark-icon");
  const isDark = body.classList.contains("dark-mode");

  if (isDark) {
    body.classList.remove("dark-mode");
    container.classList.remove("dark-mode");
    container.classList.add("light-mode");
    localStorage.setItem("darkMode", "false");
    icon.textContent = "☀️";
    const content = document.getElementById("mobile-menu-content");
    content?.classList.remove("dark-mode");
  } else {
    body.classList.add("dark-mode");
    container.classList.remove("light-mode");
    container.classList.add("dark-mode");
    localStorage.setItem("darkMode", "true");
    icon.textContent = "🌙";
    const content = document.getElementById("mobile-menu-content");
    content?.classList.add("dark-mode");
  }

  renderTasks();
  renderDone();
}

// ========== Initialize ==========
window.addEventListener("load", () => {
  const savedMode = localStorage.getItem("darkMode") === "true";
  const body = document.getElementById("body");
  const container = document.getElementById("container-box");
  const icon = document.getElementById("dark-icon");

  if (savedMode) {
    body.classList.add("dark-mode");
    container.classList.add("dark-mode");
    icon.textContent = "🌙";
  } else {
    container.classList.add("light-mode");
    icon.textContent = "☀️";
  }

  setDate(currentDate);
  updateTodayButtonVisibility();
  renderTasks();
  renderDone();
});