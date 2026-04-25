// ============================================================================
// CampusFlow ERP - Node.js Express Backend
// ============================================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// 1. INITIALIZE APP
const app = express();
const PORT = 5000;

// Middleware
app.use(cors()); // Allows your frontend to talk to this backend without security errors
app.use(express.json()); // Allows the server to understand JSON data sent from the frontend

// 2. DATABASE CONNECTION (MongoDB)
// Note: You need MongoDB installed locally, or you can use a free MongoDB Atlas cloud URL here.
const MONGO_URI = 'mongodb://127.0.0.1:27017/campusflow';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB Database'))
  .catch((err) => console.error('❌ MongoDB Connection Error:', err));


// ============================================================================
// 3. DATABASE MODELS (Schemas)
// These define the structure of your data in the database.
// ============================================================================

const courseSchema = new mongoose.Schema({
  code: { type: String, required: true },
  name: { type: String, required: true },
  credits: { type: Number, required: true },
  classesTotal: { type: Number, default: 0 },
  classesAttended: { type: Number, default: 0 },
  grade: { type: String, default: 'A' }
});
const Course = mongoose.model('Course', courseSchema);

const assignmentSchema = new mongoose.Schema({
  courseCode: { type: String, required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['assignment', 'quiz'], default: 'assignment' },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'completed'], default: 'pending' }
});
const Assignment = mongoose.model('Assignment', assignmentSchema);

const materialSchema = new mongoose.Schema({
  courseCode: { type: String, required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['pdf', 'video', 'link'], required: true },
  uploadDate: { type: String, required: true }
});
const Material = mongoose.model('Material', materialSchema);


// ============================================================================
// 4. API ROUTES (The Endpoints your frontend will call)
// ============================================================================

// --- A. GET ALL DATA (Dashboard Load) ---
app.get('/api/dashboard', async (req, res) => {
  try {
    // Fetch all data simultaneously to make it fast
    const [courses, assignments, materials] = await Promise.all([
      Course.find(),
      Assignment.find(),
      Material.find()
    ]);
    
    res.json({ courses, assignments, materials });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
});

// --- B. COURSE ROUTES (Attendance & Grades) ---

// Mark Attendance
app.put('/api/courses/:id/attendance', async (req, res) => {
  try {
    const { present } = req.body; // true or false
    const course = await Course.findById(req.params.id);
    
    if (!course) return res.status(404).json({ message: "Course not found" });

    course.classesTotal += 1;
    if (present) course.classesAttended += 1;
    
    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: "Failed to update attendance" });
  }
});

// Update Expected Grade
app.put('/api/courses/:id/grade', async (req, res) => {
  try {
    const { grade } = req.body;
    const course = await Course.findByIdAndUpdate(
      req.params.id, 
      { grade }, 
      { new: true } // returns the updated document
    );
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: "Failed to update grade" });
  }
});


// --- C. ASSIGNMENT ROUTES ---

// Toggle Task Status
app.put('/api/assignments/:id/toggle', async (req, res) => {
  try {
    const task = await Assignment.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    task.status = task.status === 'pending' ? 'completed' : 'pending';
    await task.save();
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: "Failed to update task" });
  }
});


// ============================================================================
// 5. SEED ROUTE (Run this ONCE to populate dummy data)
// ============================================================================
app.post('/api/seed', async (req, res) => {
  try {
    // Clear existing data
    await Course.deleteMany({});
    await Assignment.deleteMany({});
    await Material.deleteMany({});

    // Insert Dummy Courses
    await Course.insertMany([
      { code: 'CS201', name: 'Data Structures & Algorithms', credits: 4, classesTotal: 40, classesAttended: 32, grade: 'A' },
      { code: 'CS203', name: 'Computer Organization', credits: 3, classesTotal: 35, classesAttended: 24, grade: 'B+' },
      { code: 'MA201', name: 'Discrete Mathematics', credits: 4, classesTotal: 30, classesAttended: 28, grade: 'O' }
    ]);

    // Insert Dummy Assignments
    await Assignment.insertMany([
      { courseCode: 'CS201', title: 'Implement AVL Tree', type: 'assignment', dueDate: new Date(Date.now() + 86400000 * 2) },
      { courseCode: 'MA201', title: 'Graph Theory Quiz', type: 'quiz', dueDate: new Date(Date.now() + 86400000 * 1) }
    ]);

    // Insert Dummy Materials
    await Material.insertMany([
      { courseCode: 'CS201', title: 'Unit 1: Trees and Graphs Notes', type: 'pdf', uploadDate: 'Oct 15' },
      { courseCode: 'CS201', title: 'AVL Tree Visualization', type: 'video', uploadDate: 'Oct 18' }
    ]);

    res.json({ message: "✅ Database seeded successfully with dummy data!" });
  } catch (error) {
    res.status(500).json({ message: "Failed to seed database" });
  }
});

// 6. START SERVER
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`👉 To seed initial data, make a POST request to http://localhost:${PORT}/api/seed`);
});