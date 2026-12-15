// Creates a demo user with sample applications (handy for screenshots).
// Usage: npm run seed   ->   demo@example.com / password123
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Application = require('./models/Application');

const day = (offset) => new Date(Date.now() + offset * 24 * 60 * 60 * 1000);

const samples = [
  { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'Interview', location: 'Remote', ctc: 6, deadline: day(3), notes: 'MERN assessment submitted. Prepare to explain every component.' },
  { company: 'Infosys', role: 'Systems Engineer', status: 'Applied', location: 'Bengaluru', ctc: 3.6, appliedDate: day(-5), deadline: day(6) },
  { company: 'Razorpay', role: 'SDE Intern', status: 'Online Assessment', location: 'Bengaluru', ctc: 12, deadline: day(2), notes: 'OA on HackerRank, 90 minutes.' },
  { company: 'Zoho', role: 'Member Technical Staff', status: 'Wishlist', location: 'Chennai', ctc: 8, deadline: day(14) },
  { company: 'Swiggy', role: 'Backend Intern', status: 'Rejected', location: 'Bengaluru', appliedDate: day(-20) },
  { company: 'Atlassian', role: 'Graduate Engineer', status: 'Offer', location: 'Bengaluru', ctc: 20, appliedDate: day(-30) },
];

(async () => {
  await connectDB(process.env.MONGO_URI);
  await User.deleteOne({ email: 'demo@example.com' });
  const user = await User.create({ name: 'Demo Student', email: 'demo@example.com', password: 'password123' });
  await Application.deleteMany({ user: user._id });
  for (const s of samples) {
    await Application.create({ ...s, user: user._id, statusHistory: [{ status: s.status }] });
  }
  console.log(`Seeded ${samples.length} applications for demo@example.com / password123`);
  await mongoose.disconnect();
})();
