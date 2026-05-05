require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/gohealthy')
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/nutrition', require('./routes/nutrition'));
app.use('/api/workout', require('./routes/workout'));
app.use('/api/wellness', require('./routes/wellness'));
app.use('/api/water', require('./routes/water'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/summary', require('./routes/summary'));
app.use('/api/data', require('./routes/data'));
app.use('/api/body-metrics', require('./routes/bodyMetric'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`GoHealthy backend running on port ${PORT}`));
