const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/streakdaily')
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

const JWT_SECRET = process.env.JWT_SECRET || 'streakdaily_secret_key';

// ─── SCHEMAS ───────────────────────────────────────────────

const UserSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  email:     { type: String, required: true, unique: true },
  password:  { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const HabitSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:       { type: String, required: true },
  emoji:      { type: String, default: '⭐' },
  streak:     { type: Number, default: 0 },
  bestStreak: { type: Number, default: 0 },
  week:       { type: [Number], default: [0,0,0,0,0,0,0] },
  doneToday:  { type: Boolean, default: false },
  lastDone:   { type: Date },
  createdAt:  { type: Date, default: Date.now }
});

const HealthSchema = new mongoose.Schema({
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date:       { type: String, required: true },
  water:      { type: Number, default: 0 },
  mood:       { type: String, default: '' },
  sleepStart: { type: String, default: '' },
  sleepEnd:   { type: String, default: '' },
  sleepHours: { type: Number, default: 0 },
  weight:     { type: Number },
  height:     { type: Number },
  bmi:        { type: Number }
});

const GoalSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:     { type: String, required: true },
  type:      { type: String, enum: ['green', 'amber', 'blue'], default: 'amber' },
  progress:  { type: Number, default: 0 },
  skills:    { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now }
});

const ReminderSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:     { type: String, required: true },
  time:      { type: String, required: true },
  icon:      { type: String, default: '⭐' },
  active:    { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const User     = mongoose.model('User', UserSchema);
const Habit    = mongoose.model('Habit', HabitSchema);
const Health   = mongoose.model('Health', HealthSchema);
const Goal     = mongoose.model('Goal', GoalSchema);
const Reminder = mongoose.model('Reminder', ReminderSchema);

// ─── MIDDLEWARE ────────────────────────────────────────────

// Verify JWT token on protected routes
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Return today's date as YYYY-MM-DD
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

// ─── AUTH ROUTES ───────────────────────────────────────────

// Register a new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'All fields are required' });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ error: 'Email is already registered' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });

    const token = jwt.sign(
      { id: user._id, name: user.name, email: user.email },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login an existing user
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user)
      return res.status(400).json({ error: 'User not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ error: 'Incorrect password' });

    const token = jwt.sign(
      { id: user._id, name: user.name, email: user.email },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── HABIT ROUTES ──────────────────────────────────────────

// Get all habits for logged-in user
app.get('/api/habits', auth, async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id }).sort({ createdAt: 1 });
    const today  = todayStr();

    // Reset doneToday if the user hasn't visited since yesterday
    for (const habit of habits) {
      if (habit.lastDone &&
          habit.lastDone.toISOString().split('T')[0] !== today &&
          habit.doneToday) {
        habit.doneToday = false;
        habit.week = [...habit.week.slice(1), 0]; // shift week window
        await habit.save();
      }
    }

    res.json(habits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new habit
app.post('/api/habits', auth, async (req, res) => {
  try {
    const { name, emoji } = req.body;
    const habit = await Habit.create({
      userId: req.user.id,
      name,
      emoji: emoji || '⭐'
    });
    res.json(habit);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle a habit's completion for today
app.patch('/api/habits/:id/toggle', auth, async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    habit.doneToday = !habit.doneToday;

    if (habit.doneToday) {
      // Mark as done: increase streak
      habit.streak += 1;
      habit.bestStreak = Math.max(habit.bestStreak, habit.streak);
      habit.lastDone = new Date();
      const week = [...habit.week];
      week[6] = 1;
      habit.week = week;
    } else {
      // Undo: decrease streak
      habit.streak = Math.max(habit.streak - 1, 0);
      const week = [...habit.week];
      week[6] = 0;
      habit.week = week;
    }

    await habit.save();
    res.json(habit);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a habit
app.delete('/api/habits/:id', auth, async (req, res) => {
  try {
    await Habit.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── HEALTH ROUTES ─────────────────────────────────────────

// Get today's health log (creates one if not exists)
app.get('/api/health/today', auth, async (req, res) => {
  try {
    let log = await Health.findOne({ userId: req.user.id, date: todayStr() });
    if (!log) log = await Health.create({ userId: req.user.id, date: todayStr() });
    res.json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update today's health log
app.patch('/api/health/today', auth, async (req, res) => {
  try {
    const log = await Health.findOneAndUpdate(
      { userId: req.user.id, date: todayStr() },
      { $set: req.body },
      { new: true, upsert: true }
    );
    res.json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get health history for last 30 days
app.get('/api/health/history', auth, async (req, res) => {
  try {
    const logs = await Health.find({ userId: req.user.id })
      .sort({ date: -1 })
      .limit(30);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── CAREER GOAL ROUTES ────────────────────────────────────

// Get all goals
app.get('/api/goals', auth, async (req, res) => {
  try {
    const goals = await Goal.find({ userId: req.user.id }).sort({ createdAt: 1 });
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new goal
app.post('/api/goals', auth, async (req, res) => {
  try {
    const { title, type, skills } = req.body;
    const goal = await Goal.create({
      userId: req.user.id,
      title,
      type:   type   || 'amber',
      skills: skills || []
    });
    res.json(goal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update goal progress or title
app.patch('/api/goals/:id', auth, async (req, res) => {
  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: req.body },
      { new: true }
    );
    res.json(goal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a goal
app.delete('/api/goals/:id', auth, async (req, res) => {
  try {
    await Goal.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── REMINDER ROUTES ───────────────────────────────────────

// Get all reminders
app.get('/api/reminders', auth, async (req, res) => {
  try {
    const reminders = await Reminder.find({ userId: req.user.id }).sort({ time: 1 });
    res.json(reminders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a reminder
app.post('/api/reminders', auth, async (req, res) => {
  try {
    const { title, time, icon } = req.body;
    const reminder = await Reminder.create({
      userId: req.user.id,
      title,
      time,
      icon: icon || '⭐'
    });
    res.json(reminder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a reminder
app.delete('/api/reminders/:id', auth, async (req, res) => {
  try {
    await Reminder.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DASHBOARD STATS ───────────────────────────────────────

app.get('/api/stats', auth, async (req, res) => {
  try {
    const habits      = await Habit.find({ userId: req.user.id });
    const goals       = await Goal.find({ userId: req.user.id });
    const todayHealth = await Health.findOne({ userId: req.user.id, date: todayStr() });

    res.json({
      totalHabits:        habits.length,
      doneToday:          habits.filter(h => h.doneToday).length,
      bestStreak:         Math.max(...habits.map(h => h.bestStreak || 0), 0),
      totalGoals:         goals.length,
      avgGoalProgress:    goals.length
        ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
        : 0,
      waterToday:         todayHealth?.water || 0,
      moodToday:          todayHealth?.mood  || ''
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── START SERVER ──────────────────────────────────────────

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Streak Daily server is running at http://localhost:${PORT}`);
});
