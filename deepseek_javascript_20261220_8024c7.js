// ============================================================
//  ASHU HOSTER — Complete Single File (Backend + Frontend)
//  Install: npm install express multer vm2
//  Run:     node server.js
//  Open:    http://localhost:3000
// ============================================================

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const { VM } = require('vm2');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- uploads folder ----------
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// ---------- static serve ----------
app.use('/files', express.static(UPLOAD_DIR));

// ---------- multer setup ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + file.originalname.replace(/\s+/g, '_');
    cb(null, unique);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }
});

// ============================================================
//  FRONTEND HTML
// ============================================================
const HTML_PAGE = `<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Ashu Hoster</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; font-family:'Segoe UI',sans-serif; }
  body {
    min-height:100vh; background:linear-gradient(135deg,#0f0c29,#302b63,#24243e);
    color:#fff; display:flex; flex-direction:column; align-items:center; padding:40px 20px;
  }
  .container { width:100%; max-width:600px; }
  h1 {
    font-size:2.6rem; text-align:center; margin-bottom:6px;
    background:linear-gradient(90deg,#00f5ff,#ff00e6);
    -webkit-background-clip:text; -webkit-text-fill-color:transparent;
    font-weight:800;
  }
  p.sub { text-align:center; color:#9aa; margin-bottom:30px; }
  .card {
    background:rgba(255,255,255,0.06); backdrop-filter:blur(12px);
    border:1px solid rgba(255,255,255,0.15); border-radius:18px;
    padding:28px; box-shadow:0 10px 50px rgba(0,0,0,0.6);
  }
  .upload-box {
    border:2px dashed rgba(255,255,255,0.3); border-radius:14px;
    padding:32px 20px; text-align:center; cursor:pointer;
    transition:.3s; margin-bottom:18px;
  }
  .upload-box:hover, .upload-box.dragover {
    border-color:#00f5ff; background:rgba(0,245,255,0.06);
  }
  .upload-box input { display:none; }
  .upload-box label { cursor:pointer; display:block; }
  .upload-box .icon { font-size:2.8rem; margin-bottom:10px; }
  .upload-box .hint { font-size:.8rem; color:#889; margin-top:6px; }
  button {
    width:100%; padding:14px; border:none; border-radius:10px;
    font-size:1rem; font-weight:600; cursor:pointer;
    margin-top:10px; transition:.25s; color:#fff;
  }
  #uploadBtn { background:linear-gradient(90deg,#00c6ff,#0072ff); }
  #runBtn { background:linear-gradient(90deg,#ff512f,#dd2476); display:none; }
  button:disabled { opacity:.5; cursor:not-allowed; }
  .file-name { margin-top:12px; color:#00f5ff; font-size:.9rem; word-break:break-all; }
  #status {
    margin-top:18px; padding:16px; border-radius:12px;
    background:rgba(0,0,0,0.45); border:1px solid rgba(255,255,255,0.1);
    font-size:.9rem; white-space:pre-wrap; word-break:break-all;
    display:none; font-family:'Courier New',monospace;
    max-height:300px; overflow-y:auto;
  }
  a { color:#00f5ff; }
  .footer { text-align:center; color:#667; font-size:.8rem; margin-top:24px; }
</style>
</head>
<body>
  <div class="container">
    <h1>Ashu Hoster</h1>
    <p class="sub">File upload karo, host karo, run karo ⚡</p>
    <div class="card">
      <div class="upload-box" id="dropZone">
        <label for="fileInput">
          <div class="icon">📤</div>
          <div><strong>Upload</strong> button dabao ya file drag karo</div>
          <div class="hint">.js / .py / .sh / .html / kuch bhi (max 50MB)</div>
        </label>
        <input type="file" id="fileInput">
      </div>
      <div class="file-name" id="fileName"></div>
      <button id="uploadBtn">Upload File</button>
      <button id="runBtn">▶ Run / Host</button>
      <div id="status"></div>
    </div>
    <div class="footer">Ashu Hoster © 2025</div>
  </div>

<script>
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const runBtn = document.getElementById('runBtn');
const statusBox = document.getElementById('status');
const fileName = document.getElementById('fileName');
const dropZone = document.getElementById('dropZone');
let uploadedFile = null;

function showStatus(msg) {
  statusBox.style.display = 'block';
  statusBox.textContent = msg;
}

fileInput.addEventListener('change', () => {
  if (fileInput.files.length) {
    fileName.textContent = '📎 ' + fileInput.files[0].name;
    runBtn.style.display = 'none';
    statusBox.style.display = 'none';
  }
});

uploadBtn.addEventListener('click', async () => {
  const file = fileInput.files[0];
  if (!file) { showStatus('Pehle file select karo!'); return; }
  uploadBtn.disabled = true;
  showStatus('Upload ho raha hai...');
  const formData = new FormData();
  formData.append('file', file);
  try {
    const res = await fetch('/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (data.success) {
      uploadedFile = data.filename;
      showStatus('✅ Upload ho gaya!\\n\\nURL: ' + window.location.origin + data.url);
      runBtn.style.display = 'block';
    } else {
      showStatus('❌ Error: ' + data.error);
    }
  } catch (e) {
    showStatus('❌ Upload fail: ' + e.message);
  }
  uploadBtn.disabled = false;
});

runBtn.addEventListener('click', async () => {
  if (!uploadedFile) { showStatus('Pehle upload karo!'); return; }
  runBtn.disabled = true;
  showStatus('Run ho raha hai...');
  try {
    const res = await fetch('/run/' + encodeURIComponent(uploadedFile), { method: 'POST' });
    const data = await res.json();
    if (data.type === 'hosted') {
      showStatus('✅ File host ho gayi!\\n\\nURL: ' + window.location.origin + data.url);
    } else if (data.success) {
      showStatus('✅ OUTPUT:\\n' + data.output + (data.stderr ? '\\n\\nSTDERR:\\n' + data.stderr : ''));
    } else {
      showStatus('❌ Run fail:\\n' + (data.error || '') + '\\n' + (data.stderr || ''));
    }
  } catch (e) {
    showStatus('❌ Run fail: ' + e.message);
  }
  runBtn.disabled = false;
});

dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  if (e.dataTransfer.files.length) {
    fileInput.files = e.dataTransfer.files;
    fileName.textContent = '📎 ' + e.dataTransfer.files[0].name;
  }
});
</script>
</body>
</html>`;

app.get('/', (req, res) => res.type('html').send(HTML_PAGE));

// ============================================================
//  API ROUTES
// ============================================================

// 1) UPLOAD
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Koi file nahi mili' });
  res.json({
    success: true,
    filename: req.file.filename,
    original: req.file.originalname,
    size: req.file.size,
    url: `/files/${req.file.filename}`
  });
});

// 2) RUN / HOST
app.post('/run/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(UPLOAD_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File nahi mili' });
  }

  const ext = path.extname(filename).toLowerCase();

  // JS — vm2 sandbox
  if (ext === '.js') {
    try {
      const code = fs.readFileSync(filePath, 'utf8');
      let output = '';
      const origLog = console.log;
      console.log = (...args) => { output += args.join(' ') + '\\n'; };
      const vm = new VM({ timeout: 5000, sandbox: { console } });
      try {
        vm.run(code);
      } finally {
        console.log = origLog;
      }
      return res.json({ success: true, type: 'executed', output: output || '(no output)', stderr: '' });
    } catch (e) {
      return res.json({ success: false, type: 'executed', error: e.message, stderr: '' });
    }
  }

  // Python / shell
  let command = '';
  if (ext === '.py') command = `python3 "${filePath}" || python "${filePath}"`;
  else if (ext === '.sh') command = `bash "${filePath}"`;
  else {
    return res.json({ success: true, type: 'hosted', message: 'File host ho gayi', url: `/files/${filename}` });
  }

  exec(command, { timeout: 10000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
    if (error) {
      return res.json({
        success: false,
        type: 'executed',
        error: error.message + ' (Note: free platforms par child process restricted ho sakta hai)',
        stderr: stderr || ''
      });
    }
    res.json({ success: true, type: 'executed', output: stdout || '(no output)', stderr: stderr || '' });
  });
});

// 3) LIST
app.get('/list', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ error: 'Read fail' });
    res.json(files);
  });
});

// 4) DELETE
app.delete('/delete/:filename', (req, res) => {
  const filePath = path.join(UPLOAD_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File nahi mili' });
  fs.unlink(filePath, (err) => {
    if (err) return res.status(500).json({ error: 'Delete fail' });
    res.json({ success: true });
  });
});

// ---------- start ----------
app.listen(PORT, () => {
  console.log('🚀 Ashu Hoster chal raha hai: http://localhost:' + PORT);
});