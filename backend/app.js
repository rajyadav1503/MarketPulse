const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ success: true, service: 'marketpulse-api', time: new Date().toISOString() }));
app.use('/api', routes);

const distPath = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(distPath));
app.get(/^\/(?!api|socket\.io).*/, (_req, res, next) => {
  res.sendFile(path.join(distPath, 'index.html'), (err) => (err ? next() : undefined));
});

app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
