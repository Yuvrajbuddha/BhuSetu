import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.static(distDir, { index: 'index.html', dotfiles: 'deny' }));

app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.sendFile(path.join(distDir, 'index.html'));
  }
  next();
});

app.listen(PORT, HOST, () => {
  console.log(`BhuSetu server running at http://${HOST}:${PORT}`);
});
