'use strict';
const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use('/css', express.static(path.join(__dirname, 'css'), { dotfiles: 'ignore', etag: false, lastModified: false }));
app.use('/js', express.static(path.join(__dirname, 'js'), { dotfiles: 'ignore', etag: false, lastModified: false }));

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
