'use strict';
const express = require('express');
const path = require('path');
const app = express();
const appDir = path.join(__dirname, '../client');
const port = process.env.X_ZOHO_CATALYST_LISTEN_PORT || process.env.PORT || 9000;

// Serve static files from the React app
app.use(express.static(appDir));

// Handle client-side routing - serve index.html for all routes
app.get('*', function (req, res) {
  res.sendFile(path.join(appDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`🚀 AccessMate Frontend Server running on port ${port}`);
  console.log(`📁 Serving files from: ${appDir}`);
});
