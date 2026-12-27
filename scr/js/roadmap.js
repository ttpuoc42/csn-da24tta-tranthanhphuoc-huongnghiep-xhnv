function progress(job) {
  const total = taskKeys(job).length, done = book.tasks[job.id]?.length || 0;
  const percent = Math.round(done / total * 100);
  return `<div class="apart"><b>Đã hoàn thành ${done}/${total} nhiệm vụ</b><strong class="percent">${percent}%</strong></div>
    <progress max="${total}" value="${done}" aria-label="Tiến độ lộ trình">${percent}%</progress>`;
}
function chooseCareer(id) {
  if (!byId(id)) return;
  book.target = id; saveBook();
  $('#modal').close();
  if (location.hash === '#roadmap') render();
  else location.hash = 'roadmap';
}
function roadmapPage(year) {
  const job = byId(book.target) || careersData[0];
  const done = book.tasks[job.id] || [];
  const firstOpen = job.phases.findIndex((phase,p)=>phase.tasks.some((_,t)=>!done.includes(`p${p}_t${t}`)));
  const active = /^[1-4]$/.test(year) ? Number(year)-1 : Math.max(0,firstOpen);
  page.innerHTML = `<div class="apart heading"><h1>Lộ trình 4 năm</h1><div class="actions">
      <span class="status" data-status></span>
      <button class="btn outline" data-action="print">${icon('print')} In / Lưu PDF</button></div></div>
    <div class="panel plan">
      <label for="chosen" class="kicker">${book.target?'Nghề đang theo dõi':'Chọn nghề mục tiêu'}</label>
      <div class="row"><select id="chosen">${careersData.map(c=>`<option value="${c.id}" ${c===job?'selected':''}>${c.title}</option>`).join('')}</select>${star(job)}</div>
      <h2 class="print-only">${job.title}</h2>
      <div id="progress">${progress(job)}</div>
      <div class="apart"><button class="text-link" data-detail="${job.id}">Tìm hiểu nghề này</button>
        ${!book.target?`<button class="text-link" data-track="${job.id}">Theo dõi nghề này</button>`:''}
        <button class="subtle" id="reset" ${done.length?'':'hidden'}>Đặt lại tiến độ</button></div>
    </div>
    <div class="tip">${icon('cap')}<div><b>Gợi ý tại giảng đường</b><p>${job.campusTips}</p></div></div>
    <div class="phases">${job.phases.map((phase,p)=>`
      <details class="panel phase" ${active===p?'open':''}>
        <summary><span class="year-no">${p+1}</span><span>${phase.stage.replace(/^Năm \d+:\s*/, '')}</span><span class="tally"></span></summary>
        <p>${phase.goal}</p>
        ${phase.tasks.map((task,t)=>{
          const k = `p${p}_t${t}`;
          return `<label class="task"><input type="checkbox" value="${k}" ${done.includes(k)?'checked':''}><span>${task}</span></label>`;
        }).join('')}
      </details>`).join('')}</div>
    <section class="panel notes"><label for="notes" class="row">${icon('edit')}Ghi chú của tôi</label>
      <p>Ghi chú được lưu riêng cho từng nghề.</p>
      <textarea id="notes" maxlength="2000" rows="4" placeholder="Ví dụ, đăng ký câu lạc bộ truyền thông trước thứ Sáu…"></textarea>
      <p id="print-note" class="print-only"></p>
      <div class="apart"><span data-status class="status"></span><button class="btn primary" id="save-note">${icon('disk')}Lưu ghi chú</button></div>
    </section>`;
  function update() {
    $('#progress').innerHTML = progress(job);
    $('#reset').hidden = !book.tasks[job.id]?.length;
    document.querySelectorAll('.phase').forEach(block=>{
      const count = block.querySelectorAll('input:checked').length;
      const total = block.querySelectorAll('input').length;
      block.querySelector('.tally').textContent = count+'/'+total;
      block.classList.toggle('complete', count===total);
    });
  }
  function track() {
    book.target = job.id;
    $('label[for=chosen]').textContent = 'Nghề đang theo dõi';
    $('.plan [data-track]')?.remove();
  }
  $('#chosen').onchange = e=>chooseCareer(e.target.value);
  $('.phases').onchange = () => {
    track();
    book.tasks[job.id] = Array.from(document.querySelectorAll('.task input:checked'),box=>box.value);
    saveBook(); update();
  };
  $('#reset').onclick = ()=>{
    if (confirm('Bỏ toàn bộ dấu tích của nghề này? Ghi chú và các nghề khác vẫn được giữ.')) {
      delete book.tasks[job.id]; saveBook(); render(false);
    }
  };
  const note = $('#notes');
  note.value = book.notes[job.id] || '';
  $('#print-note').textContent = note.value;
  note.oninput = ()=>{
    track();
    book.notes[job.id] = note.value;
    $('#print-note').textContent = note.value;
    saveBook(480);
  };
  $('#save-note').onclick = async ()=>{
    note.oninput(); await send();
    toast(dirty ? statusMessage : 'Đã lưu ghi chú');
  };
  update();
}
let closedPhases = [];
window.addEventListener('beforeprint',()=>{
  closedPhases = Array.from(document.querySelectorAll('details.phase:not([open])'));
  closedPhases.forEach(el=>el.open=true);
});
window.addEventListener('afterprint',()=>closedPhases.forEach(el=>el.open=false));
