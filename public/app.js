// ─── CONFIGURATION ─────────────────────────────────────────
// API base URL — empty string means same origin (same server)
// Change to 'http://localhost:5000' only if frontend and backend run separately
const API_BASE = '';

// ─── APPLICATION STATE ──────────────────────────────────────
let token       = localStorage.getItem('sd_token') || '';
let currentUser = JSON.parse(localStorage.getItem('sd_user') || 'null');
let habits      = [];
let goals       = [];
let reminders   = [];
let healthLog   = {};
let tipIndex    = 0;

// ─── MOTIVATIONAL QUOTES ────────────────────────────────────
const QUOTES = [
  { text: 'One missed day can break a habit. Stay consistent!',    sub: "Don't break the chain. You got this." },
  { text: 'Small daily improvements lead to big long-term results.', sub: 'Consistency is your superpower.' },
  { text: 'Your future self will thank you for the work you do today.', sub: "Keep showing up every single day." },
  { text: 'Discipline is choosing what you want most over what you want now.', sub: 'Stay focused on the bigger picture.' },
  { text: 'You don\'t have to be great to start, but you have to start to be great.', sub: 'Begin today, not tomorrow.' },
  { text: 'Champions train on their worst days too.',              sub: 'Push through when it gets hard.' },
  { text: 'Every action you take is a vote for the person you want to become.', sub: 'Make each vote count.' },
];

// ─── CAREER TIPS ────────────────────────────────────────────
const CAREER_TIPS = [
  'Study for 30 minutes every day — the compound effect is real. (Tap to refresh)',
  'Keep your LinkedIn profile updated. Opportunities come to visible people.',
  'Build one new connection every week. Networking is growth, not awkward.',
  'Failure is feedback. Learn, adjust, and try again. That\'s the career game.',
  'Write down 3 things you learned today. Writing strengthens memory and clarity.',
  'Start a side project. It becomes your portfolio and proves what you can do.',
  'Ask your manager or peers for feedback. Bold move equals fast growth.',
  'Protect your sleep, exercise, and learning time. Career growth starts with your wellbeing.',
  'Read one industry article per day. Stay ahead of trends in your field.',
  'Teach what you know. Teaching is the fastest way to master a subject.',
];

// ─── MOOD MESSAGES ──────────────────────────────────────────
const MOOD_MESSAGES = {
  '😞': 'Feeling down? Take a short break, breathe, and be kind to yourself.',
  '😐': 'An average day is still a day forward. Do one good thing.',
  '🙂': 'Good vibes! Channel this energy into your most important task.',
  '😄': 'You are in a great mood! Productivity is at its peak right now.',
  '🤩': 'Absolute peak state! Tackle your hardest challenge right now.',
};

// ─── API HELPER ─────────────────────────────────────────────
/**
 * Makes an authenticated API call to the backend.
 * @param {string} method - HTTP method (GET, POST, PATCH, DELETE)
 * @param {string} path   - API endpoint path (e.g. '/api/habits')
 * @param {object} body   - Optional request body for POST/PATCH
 * @returns {Promise<object>} - Parsed JSON response
 */
async function apiCall(method, path, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };

  // Attach JWT token for authenticated routes
  if (token) {
    options.headers['Authorization'] = 'Bearer ' + token;
  }

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(API_BASE + path, options);
  const data     = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

// ─── TOAST NOTIFICATION ─────────────────────────────────────
function showToast(message) {
  let toastEl = document.getElementById('toastEl');
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'toastEl';
    toastEl.className = 'toast';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2500);
}

// ─── AUTH FUNCTIONS ─────────────────────────────────────────

// Switch between Login and Register tabs
function showAuth(type) {
  document.querySelectorAll('.auth-tab').forEach(tab => tab.classList.remove('active'));
  document.querySelector(`[onclick="showAuth('${type}')"]`).classList.add('active');
  document.getElementById('loginForm').style.display    = type === 'login'    ? 'block' : 'none';
  document.getElementById('registerForm').style.display = type === 'register' ? 'block' : 'none';
}

// Log in an existing user
async function login() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl  = document.getElementById('loginError');
  errorEl.textContent = '';

  if (!email || !password) {
    errorEl.textContent = 'Please enter your email and password.';
    return;
  }

  try {
    const data = await apiCall('POST', '/api/auth/login', { email, password });
    saveSession(data);
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

// Register a new user
async function register() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const errorEl  = document.getElementById('regError');
  errorEl.textContent = '';

  if (!name || !email || !password) {
    errorEl.textContent = 'All fields are required.';
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters.';
    return;
  }

  try {
    const data = await apiCall('POST', '/api/auth/register', { name, email, password });
    saveSession(data);
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

// Save session to localStorage and show the app
function saveSession(data) {
  token       = data.token;
  currentUser = data.user;
  localStorage.setItem('sd_token', token);
  localStorage.setItem('sd_user', JSON.stringify(currentUser));
  initApp();
}

// Log out the current user
function logout() {
  token       = '';
  currentUser = null;
  localStorage.removeItem('sd_token');
  localStorage.removeItem('sd_user');
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('mainApp').style.display    = 'none';
}

// ─── APP INITIALIZATION ─────────────────────────────────────
function initApp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('mainApp').style.display    = 'block';

  // Set header info
  document.getElementById('welcomeBar').textContent =
    `Welcome back, ${currentUser.name}! Ready to build your streak today?`;
  document.getElementById('dateTag').textContent =
    new Date().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  // Load all data in parallel
  Promise.all([
    loadHabits(),
    loadHealth(),
    loadGoals(),
    loadReminders()
  ]);

  // Set initial career tip
  document.getElementById('careerTip').textContent = CAREER_TIPS[0];

  // Calculate sleep on load
  calcSleep();
}

// ─── TAB NAVIGATION ─────────────────────────────────────────
function switchTab(tabName) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelector(`[onclick="switchTab('${tabName}')"]`).classList.add('active');
  document.getElementById('tab-' + tabName).classList.add('active');
}

// ─── HABITS ─────────────────────────────────────────────────

// Load all habits from the backend
async function loadHabits() {
  document.getElementById('habitsLoading').style.display = 'block';
  try {
    habits = await apiCall('GET', '/api/habits');
    renderHabits();
    updateHabitStats();
  } catch (err) {
    showToast('Could not load habits. Please refresh.');
  }
  document.getElementById('habitsLoading').style.display = 'none';
}

// Render the habits list in the DOM
function renderHabits() {
  const listEl = document.getElementById('habitsList');

  if (!habits.length) {
    listEl.innerHTML = '<div class="empty-state">No habits yet. Add your first habit below and start building your streak!</div>';
    return;
  }

  listEl.innerHTML = habits.map(habit => {
    const week = habit.week || [0, 0, 0, 0, 0, 0, 0];

    // Render 7 dots showing completion history this week
    const dots = week.map((done, i) => {
      if (i === 6) {
        return `<div class="dot ${habit.doneToday ? 'filled' : 'today'}"></div>`;
      }
      return `<div class="dot ${done ? 'filled' : ''}"></div>`;
    }).join('');

    return `
      <div class="habit-card ${habit.doneToday ? 'done' : ''}" onclick="toggleHabit('${habit._id}')">
        <div class="check-circle">${habit.doneToday ? '✓' : ''}</div>
        <div class="habit-info">
          <div class="habit-name">${habit.emoji || '⭐'} ${habit.name}</div>
          <div class="week-dots">${dots}</div>
        </div>
        <div class="streak-badge">${habit.streak || 0} 🔥</div>
        <button class="habit-del" onclick="deleteHabit(event, '${habit._id}')" title="Delete habit">✕</button>
      </div>
    `;
  }).join('');
}

// Update the stats cards and progress bar
function updateHabitStats() {
  const doneCount  = habits.filter(h => h.doneToday).length;
  const totalCount = habits.length;
  const bestStreak = Math.max(...habits.map(h => h.bestStreak || h.streak || 0), 0);
  const percentage = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  document.getElementById('statDone').textContent      = doneCount;
  document.getElementById('statTotal').textContent     = totalCount;
  document.getElementById('statBest').textContent      = bestStreak;
  document.getElementById('progressPct').textContent   = percentage + '%';
  document.getElementById('progressFill').style.width  = percentage + '%';
}

// Toggle a habit's done status for today
async function toggleHabit(id) {
  try {
    const updated = await apiCall('PATCH', `/api/habits/${id}/toggle`);
    const index   = habits.findIndex(h => h._id === id);
    if (index !== -1) habits[index] = updated;
    renderHabits();
    updateHabitStats();

    if (updated.doneToday) {
      showToast(`${updated.emoji} Done! Current streak: ${updated.streak} days 🔥`);
    }
  } catch (err) {
    showToast('Failed to update habit. Please try again.');
  }
}

// Add a new habit
async function addHabit() {
  const input = document.getElementById('addHabitInput');
  const emoji = document.getElementById('habitEmoji').value;
  const name  = input.value.trim();

  if (!name) {
    showToast('Please enter a habit name.');
    return;
  }

  try {
    const newHabit = await apiCall('POST', '/api/habits', { name, emoji });
    habits.push(newHabit);
    input.value = '';
    renderHabits();
    updateHabitStats();
    showToast('Habit added! Start building your streak today!');
  } catch (err) {
    showToast('Failed to add habit. Please try again.');
  }
}

// Delete a habit
async function deleteHabit(event, id) {
  event.stopPropagation(); // Prevent triggering toggle
  try {
    await apiCall('DELETE', `/api/habits/${id}`);
    habits = habits.filter(h => h._id !== id);
    renderHabits();
    updateHabitStats();
  } catch (err) {
    showToast('Failed to delete habit. Please try again.');
  }
}

// Show a random motivational quote
function refreshQuote() {
  const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  document.getElementById('quoteText').textContent = quote.text;
  document.getElementById('quoteSub').textContent  = quote.sub;
}

// ─── HEALTH ─────────────────────────────────────────────────

// Load today's health log from the backend
async function loadHealth() {
  try {
    healthLog = await apiCall('GET', '/api/health/today');
    applyHealthToUI();
  } catch (err) {
    healthLog = {};
  }
}

// Apply the loaded health data to the UI elements
function applyHealthToUI() {
  // Water
  const water = healthLog.water || 0;
  document.getElementById('waterVal').textContent = water;
  document.getElementById('waterBar').style.width = Math.min(100, Math.round((water / 8) * 100)) + '%';

  // Mood
  if (healthLog.mood) {
    document.querySelectorAll('.mood-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.mood === healthLog.mood);
    });
    document.getElementById('moodLabel').textContent = MOOD_MESSAGES[healthLog.mood] || '';
  }

  // Sleep
  if (healthLog.sleepStart) document.getElementById('sleepStart').value = healthLog.sleepStart;
  if (healthLog.sleepEnd)   document.getElementById('sleepEnd').value   = healthLog.sleepEnd;

  // BMI
  if (healthLog.weight) document.getElementById('bmiWeight').value = healthLog.weight;
  if (healthLog.height) document.getElementById('bmiHeight').value = healthLog.height;

  calcSleep();
  calcBMI();
}

// Save health data to the backend
async function saveHealthData(updates) {
  try {
    healthLog = await apiCall('PATCH', '/api/health/today', updates);
  } catch (err) {
    showToast('Failed to save health data.');
  }
}

// Update water intake counter
async function updateWater(delta) {
  const newValue = Math.max(0, Math.min(12, (healthLog.water || 0) + delta));
  document.getElementById('waterVal').textContent = newValue;
  document.getElementById('waterBar').style.width = Math.min(100, Math.round((newValue / 8) * 100)) + '%';

  if (newValue === 8) {
    showToast('Daily water target reached! Great job staying hydrated!');
  }

  await saveHealthData({ water: newValue });
  healthLog.water = newValue;
}

// Set mood for the day
async function setMood(button) {
  document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('selected'));
  button.classList.add('selected');

  const mood = button.dataset.mood;
  document.getElementById('moodLabel').textContent = MOOD_MESSAGES[mood] || '';
  await saveHealthData({ mood });
}

// Calculate sleep duration from start/end times
function calcSleep() {
  const startValue = document.getElementById('sleepStart')?.value;
  const endValue   = document.getElementById('sleepEnd')?.value;
  if (!startValue || !endValue) return;

  const [startH, startM] = startValue.split(':').map(Number);
  const [endH,   endM  ] = endValue.split(':').map(Number);
  let totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
  if (totalMinutes < 0) totalMinutes += 1440; // Handle next-day wake time

  const hours   = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  document.getElementById('sleepResult').textContent = `${hours}h ${minutes}m`;

  // Give sleep quality feedback
  let tip;
  if (totalMinutes < 360)      tip = 'Less than 6 hours is not enough. Your body needs more rest to recover.';
  else if (totalMinutes < 420) tip = 'Slightly below the recommended 7-8 hours. Try going to bed earlier.';
  else if (totalMinutes <= 540)tip = 'Great sleep duration! Your body is recovering and growing stronger.';
  else                         tip = 'More than 9 hours may leave you groggy. 7-9 hours is the ideal range.';

  document.getElementById('sleepTip').textContent = tip;
}

// Save sleep times to the backend
async function updateSleep() {
  calcSleep();
  const sleepStart = document.getElementById('sleepStart').value;
  const sleepEnd   = document.getElementById('sleepEnd').value;
  await saveHealthData({ sleepStart, sleepEnd });
}

// Calculate BMI from weight and height
function calcBMI() {
  const weight = parseFloat(document.getElementById('bmiWeight')?.value);
  const height = parseFloat(document.getElementById('bmiHeight')?.value);
  if (!weight || !height) return;

  const bmi = parseFloat((weight / ((height / 100) ** 2)).toFixed(1));
  document.getElementById('bmiResult').textContent = bmi;

  let tip;
  if (bmi < 18.5)      tip = 'Underweight — focus on nutritious, calorie-rich foods and strength training.';
  else if (bmi < 25)   tip = 'Normal weight — you are in a healthy range. Keep up the good work!';
  else if (bmi < 30)   tip = 'Overweight — increasing daily activity and improving your diet will help.';
  else                 tip = 'Obese — please consult a doctor for a safe and personalized plan.';

  document.getElementById('bmiTip').textContent = tip;
}

// Save BMI data to the backend
async function updateBMI() {
  calcBMI();
  const weight = parseFloat(document.getElementById('bmiWeight').value);
  const height = parseFloat(document.getElementById('bmiHeight').value);
  if (weight && height) {
    const bmi = parseFloat((weight / ((height / 100) ** 2)).toFixed(1));
    await saveHealthData({ weight, height, bmi });
  }
}

// ─── CAREER GOALS ────────────────────────────────────────────

// Load all goals from the backend
async function loadGoals() {
  try {
    goals = await apiCall('GET', '/api/goals');
    renderGoals();
  } catch (err) {
    showToast('Could not load career goals.');
  }
}

// Render the career goals list
function renderGoals() {
  const listEl = document.getElementById('goalsList');

  if (!goals.length) {
    listEl.innerHTML = '<div class="empty-state">No career goals yet. Add your first goal and start tracking your progress!</div>';
    return;
  }

  listEl.innerHTML = goals.map(goal => {
    const typeLabel = goal.type === 'green' ? 'Short-term' : goal.type === 'amber' ? 'Mid-term' : 'Long-term';
    return `
      <div class="career-card">
        <div class="cc-top">
          <div class="cc-title">${goal.title}</div>
          <div class="cc-tag tag-${goal.type}">${typeLabel}</div>
        </div>
        <div class="cc-progress">${goal.progress}% complete</div>
        <div class="pbar-bg">
          <div class="pbar-fill" style="width:${goal.progress}%"></div>
        </div>
        <div class="hc-actions" style="margin-top:8px;">
          <button class="hc-btn red" onclick="updateGoalProgress('${goal._id}', 10)">+10%</button>
          <button class="hc-btn red" onclick="updateGoalProgress('${goal._id}', 25)">+25%</button>
          <button class="hc-btn" onclick="deleteGoal('${goal._id}')">Remove</button>
        </div>
      </div>
    `;
  }).join('');
}

// Add a new career goal
async function addGoal() {
  const input = document.getElementById('goalInput');
  const type  = document.getElementById('goalType').value;
  const title = input.value.trim();

  if (!title) {
    showToast('Please enter a goal title.');
    return;
  }

  try {
    const newGoal = await apiCall('POST', '/api/goals', { title, type });
    goals.push(newGoal);
    input.value = '';
    renderGoals();
    showToast('Goal added! Track your progress every day.');
  } catch (err) {
    showToast('Failed to add goal. Please try again.');
  }
}

// Update the progress percentage of a goal
async function updateGoalProgress(id, increment) {
  const goal = goals.find(g => g._id === id);
  if (!goal) return;

  const newProgress = Math.min(100, goal.progress + increment);
  try {
    const updated = await apiCall('PATCH', `/api/goals/${id}`, { progress: newProgress });
    const index   = goals.findIndex(g => g._id === id);
    if (index !== -1) goals[index] = updated;
    renderGoals();
    if (newProgress === 100) showToast('Goal completed! Congratulations!');
  } catch (err) {
    showToast('Failed to update goal progress.');
  }
}

// Delete a career goal
async function deleteGoal(id) {
  try {
    await apiCall('DELETE', `/api/goals/${id}`);
    goals = goals.filter(g => g._id !== id);
    renderGoals();
  } catch (err) {
    showToast('Failed to delete goal. Please try again.');
  }
}

// Toggle a skill chip on/off
function toggleSkill(element) {
  element.classList.toggle('active');
}

// Show the next career tip
function nextTip() {
  tipIndex = (tipIndex + 1) % CAREER_TIPS.length;
  document.getElementById('careerTip').textContent = CAREER_TIPS[tipIndex];
}

// ─── REMINDERS ───────────────────────────────────────────────

// Load all reminders from the backend
async function loadReminders() {
  try {
    reminders = await apiCall('GET', '/api/reminders');
    renderReminders();
  } catch (err) {
    showToast('Could not load reminders.');
  }
}

// Render the reminders list
function renderReminders() {
  const listEl = document.getElementById('reminderList');

  if (!reminders.length) {
    listEl.innerHTML = '<div class="empty-state">No reminders set yet. Add one below to stay on track!</div>';
    return;
  }

  const now     = new Date();
  const current = now.getHours() * 60 + now.getMinutes();

  listEl.innerHTML = reminders.map(reminder => {
    const [rHour, rMin] = reminder.time.split(':').map(Number);
    const reminderTime  = rHour * 60 + rMin;
    const diffMinutes   = reminderTime - current;
    const isSoon        = Math.abs(diffMinutes) <= 30;

    let timeLabel;
    if (diffMinutes < -30)    timeLabel = `${reminder.time} (passed)`;
    else if (diffMinutes < 0) timeLabel = `${reminder.time} (just now)`;
    else if (diffMinutes < 60)timeLabel = `${reminder.time} — in ${diffMinutes} minutes`;
    else                      timeLabel = reminder.time;

    return `
      <div class="reminder-card ${isSoon ? 'soon' : ''}">
        <div class="r-icon">${reminder.icon}</div>
        <div class="r-info">
          <div class="r-title">${reminder.title}</div>
          <div class="r-time">${timeLabel}</div>
        </div>
        <button class="r-del" onclick="deleteReminder('${reminder._id}')" title="Delete reminder">✕</button>
      </div>
    `;
  }).join('');
}

// Add a new reminder
async function addReminder() {
  const title = document.getElementById('rTitle').value.trim();
  const time  = document.getElementById('rTime').value;
  const icon  = document.getElementById('rCat').value;

  if (!title) {
    showToast('Please enter a reminder title.');
    return;
  }

  if (!time) {
    showToast('Please select a time for the reminder.');
    return;
  }

  try {
    const newReminder = await apiCall('POST', '/api/reminders', { title, time, icon });
    reminders.push(newReminder);
    reminders.sort((a, b) => a.time.localeCompare(b.time));
    document.getElementById('rTitle').value = '';
    renderReminders();
    showToast('Reminder set successfully!');
  } catch (err) {
    showToast('Failed to add reminder. Please try again.');
  }
}

// Delete a reminder
async function deleteReminder(id) {
  try {
    await apiCall('DELETE', `/api/reminders/${id}`);
    reminders = reminders.filter(r => r._id !== id);
    renderReminders();
  } catch (err) {
    showToast('Failed to delete reminder. Please try again.');
  }
}

// ─── KEYBOARD SHORTCUTS ──────────────────────────────────────
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;

  const focused = document.activeElement?.id;
  if (focused === 'addHabitInput')                          addHabit();
  if (focused === 'goalInput')                              addGoal();
  if (focused === 'rTitle')                                 addReminder();
  if (focused === 'loginEmail' || focused === 'loginPassword')  login();
  if (focused === 'regName'  || focused === 'regEmail' || focused === 'regPassword') register();
});

// ─── STARTUP ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (token && currentUser) {
    // User is already logged in — show the app directly
    initApp();
  } else {
    // Show the auth screen
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('mainApp').style.display    = 'none';
  }
});
