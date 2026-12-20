const path = require('path');
const express = require('express');

const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const pagesRoutes = require('./routes/pages.routes');
const matchesRoutes = require('./routes/matches.routes');
const calculatorRoutes = require('./routes/calculator.routes');
const apiRoutes = require('./routes/api.routes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');

// parsers and static
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// logger
app.use(logger);

// routes
app.use('/', pagesRoutes);
app.use('/matches', matchesRoutes);
app.use('/', calculatorRoutes);
app.use('/api', apiRoutes);

// not found
app.use(notFound);

// error handler
app.use(errorHandler);

module.exports = app;