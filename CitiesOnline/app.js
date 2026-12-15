var express = require('express');
var path = require('path');
var logger = require('morgan');
var cookieParser = require('cookie-parser');
var index = require('./routes/index');
var users = require('./routes/users');

var app = express();
var https = require('https');

app.get('/api/geocode', function (req, res) {
  var key = process.env.GOOGLE_GEOCODING_API_KEY;
  if (!key) return res.status(503).json({ error: 'Geocoding is not configured' });

  var address = req.query.address;
  if (typeof address !== 'string' || !address.trim() || address.length > 200) {
    return res.status(400).json({ error: 'Invalid address' });
  }

  var url = 'https://maps.googleapis.com/maps/api/geocode/json?address=' +
    encodeURIComponent(address) + '&key=' + encodeURIComponent(key);
  var upstream = https.get(url, function (response) {
    res.status(response.statusCode).type('json');
    response.on('error', function () { res.destroy(); });
    response.pipe(res);
  });
  upstream.setTimeout(5000, function () { upstream.destroy(); });
  upstream.on('error', function () {
    if (!res.headersSent) res.status(502).json({ error: 'Geocoding request failed' });
  });
});

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// uncomment after placing your favicon in /public
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
/*app.use(sassMiddleware({
  src: path.join(__dirname, 'public'),
  dest: path.join(__dirname, 'public'),
  indentedSyntax: true, // true = .sass and false = .scss
  sourceMap: true
}));*/
const vendorSources = {
  'react.js': path.join(path.dirname(require.resolve('react/package.json')), 'umd/react.production.min.js'),
  'react-dom.js': path.join(path.dirname(require.resolve('react-dom/package.json')), 'umd/react-dom.production.min.js'),
  'babel.min.js': path.join(path.dirname(require.resolve('@babel/standalone')), 'babel.min.js'),
  'jquery.slim.min.js': path.join(path.dirname(require.resolve('jquery')), 'jquery.slim.min.js'),
  'axios.min.js': path.join(path.dirname(require.resolve('axios/package.json')), 'dist/axios.min.js')
};
for (const [file, source] of Object.entries(vendorSources)) {
  app.get('/vendor/' + file, (req, res) => res.sendFile(source));
}

app.use(express.static(path.join(__dirname, 'public')));

app.use('/', index);
app.use('/users', users);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  var err = new Error('Not Found');
  err.status = 404;
  next(err);
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
