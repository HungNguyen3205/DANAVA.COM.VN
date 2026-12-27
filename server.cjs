// cPanel Application Startup File (nhánh deploy-staging). STAGING: biến môi trường phải trỏ database / DANAVA_DATA_DIR RIÊNG, không dùng của production.
const path = require('node:path');
process.env.HOSTNAME = process.env.DANAVA_HOSTNAME || '0.0.0.0';
process.env.DANAVA_DATA_DIR = process.env.DANAVA_DATA_DIR || path.join(__dirname, '.data');
require('./standalone/server.js');
