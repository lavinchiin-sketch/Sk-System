import express from 'npm:express@4.22.3';
import api from './app.mjs';

const server = express();
server.use('/sk-api', api);
server.listen(8000);
