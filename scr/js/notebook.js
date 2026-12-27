function formatTime(time) {
  return new Date(time).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
function notebookPage() {
  const {target,favorites,history,draft,updated} = book;
  const tracked = careersData.filter(j=>j.id===target || book.tasks[j.id]?.length || book.notes[j.id])
    .sort((a,b)=>Number(b.id===target)-Number(a.id===target));
  page.innerHTML = `<div class="apart heading"><h1>Sổ tay của tôi</h1><span class="status" data-status></span></div>
    <div class="backup panel apart">
      <div><h3>${icon('disk')} Dữ liệu của tôi</h3>
        <p>${updated ? 'Cập nhật gần nhất lúc '+formatTime(updated)+'. ' : ''}${mode==='cloud'?'Dữ liệu được đồng bộ theo tài khoản của bạn.':mode==='sqlite'?'Dữ liệu nằm trong cơ sở dữ liệu SQLite trên máy này.':'Dữ liệu chỉ lưu trong trình duyệt này. Hãy sao lưu trước khi đổi máy hoặc xóa dữ liệu duyệt web.'}</p>
      </div>
      <div class="actions"><button data-action="backup" class="btn primary">${icon('download')}Sao lưu</button>
        <button data-action="restore" class="btn outline">${icon('upload')}Khôi phục</button></div>
      <input id="upload" type="file" accept=".json,application/json" hidden>
    </div>
    <div class="book-grid">
      <section class="panel"><h2>${icon('route')}Lộ trình của tôi</h2>
      ${tracked.length?tracked.map(j=>`<div class="record">
        ${j.id===target?'<span class="kicker">Đang theo dõi</span>':''}
        <h3>${j.title}</h3>${progress(j)}
        <p class="excerpt" data-note="${j.id}"></p>
        <button class="text-link" data-track="${j.id}">Mở lộ trình</button></div>`).join(''):
        '<p>Chọn một nghề để theo dõi từng nhiệm vụ qua 4 năm đại học.</p><a class="text-link" href="#careers">Chọn nghề mục tiêu</a>'}
      </section>
      <section class="panel"><h2>${icon('history')}Trắc nghiệm</h2>
        ${draft?`<div class="record"><b>Bài đang làm · Câu ${draft.index+1}/${quizQuestions.length}</b><br><a class="text-link" href="#quiz">Tiếp tục làm bài</a></div>`:''}
        ${!draft && !history.length?'<p>Làm bài trắc nghiệm để xem thế mạnh và các nghề phù hợp.</p><a class="text-link" href="#quiz">Bắt đầu trắc nghiệm</a>':''}
        ${history.length?`<small>Lưu tối đa 30 kết quả gần nhất</small><div class="history">${history.map((h,i)=>`<div class="record"><small>${formatTime(h.at)}</small><h3>${resultFor(h.answers).jobs[0].job.title}</h3>
          <a class="text-link" href="#quiz/${i}">Xem kết quả</a></div>`).join('')}</div>`:''}
      </section>
    </div>
    <div class="section-title"><h2>Nghề đã lưu (${favorites.length})</h2><a class="text-link" href="#careers">Thư viện nghề</a></div>
    <div class="grid">${favorites.length?favorites.map(k=>jobCard(byId(k))).join(''):'<p class="empty">Nhấn biểu tượng đánh dấu trên thẻ nghề để lưu vào đây.</p>'}</div>`;
  document.querySelectorAll('[data-note]').forEach(el=>el.textContent=book.notes[el.dataset.note]||'');
  $('#upload').onchange = importBook;
}
function exportBook() {
  const blob = new Blob([JSON.stringify(book,null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'So-tay-XHNV-' + new Date().toISOString().slice(0,10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
async function importBook(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  let parsed;
  try {
    if (file.size > 256000) throw Error();
    parsed = JSON.parse(await file.text());
    if (!validBook(parsed)) throw Error();
  } catch { toast('Tệp không đúng định dạng sổ tay XHNV. Dữ liệu cũ vẫn được giữ.'); return; }
  if (!confirm(`Bản sao có ${parsed.favorites.length} nghề đã lưu và ${parsed.history.length} kết quả. Thay thế toàn bộ sổ tay hiện tại?`)) return;
  book = parsed; saveBook(); render(); toast('Đã nhập bản sao vào sổ tay.');
}
