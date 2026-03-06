import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import moduleRoutes from './routes/modules.js';
import scriptRoutes from './routes/testScripts.js';
import customerRoutes from './routes/customers.js';
import configRoutes from './routes/customerConfigs.js';
import userRoutes from './routes/users.js';
import testRunRoutes from './routes/testRuns.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/modules', moduleRoutes);
app.use('/api/test-scripts', scriptRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/customer-configs', configRoutes);
app.use('/api/users', userRoutes);
app.use('/api/test-runs', testRunRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
