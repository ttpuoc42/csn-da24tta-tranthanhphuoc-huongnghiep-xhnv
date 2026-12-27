// Bản HTML lưu tại trình duyệt. Bản máy chủ dùng SQLite và số phiên bản để ngăn ghi đè.
const mode = document.documentElement.dataset.store;
const remote = mode !== 'browser';
const endpoint = '/api/notebook';
const localKey = 'xhnv.book.v1';
let book = emptyBook(), revision = 0, scope = '', pendingKey = '';
let statusMessage = '', dirty = false, sending = false, conflict = false, timer;
const byId = id => careersData.find(c => c.id === id);
const $ = selector => document.querySelector(selector);
function setStatus(message) {
  statusMessage = message;
  document.querySelectorAll('[data-status]').forEach(el => el.textContent = message);
}
function warning(message, actions = '') {
  const bar = $('#warning');
  bar.hidden = !message;
  bar.innerHTML = message ? `<div class="wrap"><span>${message}</span>${actions}</div>` : '';
}
function tryRead(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function tryWrite(key,value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch { return false; }
}
// Chỉ đọc dữ liệu của phiên bản cũ khi cùng địa chỉ lưu trữ, giữ nguyên các khóa cũ.
function readLegacy() {
  const b = emptyBook();
  const target = tryRead('selectedCareerId');
  if (byId(target)) b.target = target;
  for (const career of careersData) {
    try {
      const saved = JSON.parse(tryRead('tasks_' + career.id));
      const keys = taskKeys(career).filter(k => saved?.[k] === true);
      if (keys.length) b.tasks[career.id] = keys;
    } catch { /* Bỏ qua riêng nghề có dữ liệu lỗi. */ }
  }
  return b;
}
function savedStatus() {
  const place = {browser:'trình duyệt này', sqlite:'SQLite trên máy', cloud:'tài khoản của bạn'}[mode];
  setStatus((book.updated ? 'Đã lưu vào ' : 'Tự động lưu vào ') + place);
}
function saveBook(delay = 0) {
  book.updated = new Date().toISOString();
  if (!remote) {
    if (tryWrite(localKey,JSON.stringify(book))) {
      dirty = false; warning(''); savedStatus();
    } else {
      dirty = true; setStatus('Chưa lưu được vào trình duyệt');
      warning('Trình duyệt chặn lưu hoặc đã hết dung lượng. Hãy tải bản sao trước khi đóng trang.',backupButton);
    }
    return;
  }
  dirty = true;
  tryWrite(pendingKey, JSON.stringify({revision,book}));
  if (conflict) return;
  setStatus('Đang lưu…');
  clearTimeout(timer);
  timer = setTimeout(send, delay);
}
const backupButton = '<button data-action="backup">Tải bản sao</button>';
function showConflict() {
  conflict = true;
  setStatus('Có hai phiên bản');
  warning('Dữ liệu trên máy chủ đã thay đổi. Hãy sao lưu trước khi chọn bản muốn dùng.',
    backupButton+'<button data-action="server">Dùng bản máy chủ</button><button data-action="mine">Giữ bản đang mở</button>');
}
async function send() {
  if (!remote || sending || !dirty || conflict) return;
  sending = true;
  const snapshot = JSON.stringify(book);
  try {
    const response = await fetch(endpoint, {method:'PUT', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({revision,scope,book}), keepalive:snapshot.length < 19000, signal:AbortSignal.timeout(12000)});
    if (response.status === 409) { showConflict(); return; }
    if (!response.ok) throw Error();
    const data = await response.json();
    if (data.revision !== revision + 1) throw Error();
    revision = data.revision;
    dirty = snapshot !== JSON.stringify(book);
    if (dirty) {
      tryWrite(pendingKey,JSON.stringify({revision,book}));
      timer = setTimeout(send,20);
    } else {
      // Không xóa bản chờ do thẻ khác vừa tạo.
      let cache;
      try { cache = JSON.parse(tryRead(pendingKey)); } catch {}
      if (JSON.stringify(cache?.book) === snapshot) tryWrite(pendingKey,null);
      savedStatus();
    }
    warning('');
  } catch {
    setStatus('Chưa đồng bộ');
    warning('Chưa lưu được lên máy chủ. Kiểm tra kết nối rồi thử lại.', '<button data-action="retry">Thử lại</button>'+backupButton);
  } finally { sending = false; }
}
async function readServer() {
  const response = await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw Error();
  const data = await response.json();
  if (!Number.isSafeInteger(data.revision) || !data.scope || (data.book !== null && !validBook(data.book))) throw Error();
  return data;
}
async function resolveConflict(keepMine) {
  const question = keepMine ? 'Thay thế dữ liệu trên máy chủ bằng bản đang mở?' : 'Bỏ các thay đổi chưa đồng bộ và dùng bản máy chủ?';
  if (!confirm(question)) return;
  try {
    const data = await readServer();
    if (data.scope !== scope) throw Error();
    revision = data.revision; conflict = false; warning('');
    if (keepMine) { saveBook(); return; }
    dirty = false; tryWrite(pendingKey,null); book = data.book || emptyBook();
    savedStatus(); render();
  } catch { toast('Chưa đọc được bản máy chủ. Hãy thử lại.'); }
}
async function loadBook() {
  if (!remote) {
    const raw = tryRead(localKey);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (!validBook(parsed)) throw Error();
      book = parsed;
    } else {
      book = readLegacy();
      if (book.target || Object.keys(book.tasks).length) saveBook();
    }
    if (!dirty) {
      if (tryWrite('xhnv.probe', '1')) {
        tryWrite('xhnv.probe',null);
        savedStatus();
      } else {
        setStatus('Chưa thể lưu vào trình duyệt');
        warning('Trình duyệt không cho phép lưu. Hãy tải bản sao trước khi đóng trang.',backupButton);
      }
    }
    return;
  }
  const data = await readServer();
  scope = data.scope; revision = data.revision; book = data.book || emptyBook();
  pendingKey = 'xhnv.pending.' + scope;
  savedStatus();
  let pending;
  try { pending = JSON.parse(tryRead(pendingKey)); } catch {}
  if (validBook(pending?.book) && JSON.stringify(book) !== JSON.stringify(pending.book)) {
    book = pending.book; dirty = true;
    if (pending.revision !== revision) showConflict();
    else { setStatus('Đang lưu…'); send(); }
  } else if (pending) tryWrite(pendingKey,null);
}
window.addEventListener('online',send);
window.addEventListener('pagehide',send);
window.addEventListener('beforeunload',e=>{ if (dirty && !tryRead(pendingKey)) {e.preventDefault(); e.returnValue='';} });
window.addEventListener('storage',e=>{
  if (remote || e.key !== localKey || !e.newValue || dirty) return;
  try {
    const incoming = JSON.parse(e.newValue);
    if (validBook(incoming)) {book = incoming; savedStatus(); render(false);}
  } catch {}
});
