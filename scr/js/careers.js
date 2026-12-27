const groups = [...new Set(careersData.map(c=>c.category))];
let filter = 'all', query = '';
function fold(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
}
function star(job) {
  const on = book.favorites.includes(job.id);
  return `<button class="square star" data-fav="${job.id}" aria-label="${on?'Bỏ lưu':'Lưu nghề'} ${job.title}" title="${on?'Bỏ lưu':'Lưu nghề'}" aria-pressed="${on}">${icon('bookmark')}</button>`;
}
function toggleFav(id) {
  const on = book.favorites.includes(id);
  if (on) book.favorites = book.favorites.filter(k=>k!==id);
  else book.favorites.push(id);
  saveBook();
  document.querySelectorAll(`[data-fav="${id}"]`).forEach(btn=>{
    const focus = btn === document.activeElement, parent = btn.parentElement;
    btn.outerHTML = star(byId(id));
    if (focus) parent.querySelector('[data-fav]').focus({preventScroll:true});
  });
  if (route() === 'careers' && filter === 'saved') listJobs();
  if (route() === 'saved') render(false);
  toast(on ? 'Đã bỏ nghề khỏi sổ tay' : 'Đã thêm nghề vào sổ tay');
}
function skills(job,n = job.coreSkills.length) {
  return '<div class="tags">'+job.coreSkills.slice(0,n).map(s=>`<span>${s}</span>`).join('')+'</div>';
}
function jobCard(job) {
  return `<article class="panel job">
    <div class="apart"><span class="kicker">${job.category}</span>${star(job)}</div>
    <h3>${job.title}</h3>
    <p>${job.summary}</p>${skills(job,3)}
    <div class="salary"><small>Lương tham khảo</small><b>${job.salary}</b></div>
    <div class="actions"><button class="btn outline" data-detail="${job.id}">Chi tiết</button>
    <button class="btn primary" data-track="${job.id}">Lộ trình 4 năm</button></div>
  </article>`;
}
function careersPage() {
  page.innerHTML = `<div class="page-title"><h1>Thư viện nghề nghiệp</h1>
    <p>Tìm hiểu công việc hằng ngày, kỹ năng và mức lương tham khảo của từng nghề trong khối Xã hội và Nhân văn.</p></div>
    <label class="search">${icon('search')}<input id="search" type="search" placeholder="Tìm nghề hoặc kỹ năng, ví dụ PR, nhân sự, viết lách…" aria-label="Tìm nghề hoặc kỹ năng"></label>
    <div class="filters">${['all',...groups,'saved'].map(g=>`<button class="chip" data-filter="${g}">${g==='all'?'Tất cả':g==='saved'?icon('bookmark')+'Đã lưu':g}</button>`).join('')}</div>
    <p id="count" aria-live="polite"></p><div class="grid" id="jobs"></div>`;
  $('#search').value = query;
  $('#search').oninput = e => {query = e.target.value; listJobs();};
  listJobs();
}
function listJobs() {
  const key = fold(query.trim());
  const jobs = careersData.filter(c=>{
    const ok = filter==='all' || c.category===filter || (filter==='saved' && book.favorites.includes(c.id));
    const aliases = [c.id.includes('ngo')?'NGO':'', c.targetTraits.includes('viet_lach')?'viết lách':''];
    return ok && fold([c.title,c.summary,c.category,c.description,...c.coreSkills,...aliases].join(' ')).includes(key);
  });
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter));
  $('#count').textContent = jobs.length + ' nghề';
  $('#jobs').innerHTML = jobs.length ? jobs.map(jobCard).join('') :
    `<div class="empty"><p>${filter==='saved'&&!book.favorites.length?'Bạn chưa lưu nghề nào. Hãy nhấn biểu tượng đánh dấu trên thẻ nghề.':'Không tìm thấy nghề phù hợp. Hãy thử một từ khóa khác.'}</p><button class="text-link" data-action="clear-search">Xem tất cả nghề</button></div>`;
}
function detailJob(job) {
  openDialog(`<span class="kicker">${job.category}</span><h2 id="dialog-title">${job.title}</h2>
    <div class="tip">Lương tham khảo <b>${job.salary}</b></div>
    ${[['Tổng quan vị trí',job.description],['Một ngày làm việc',job.dailyWork],['Áp lực cần biết',job.challenges],['Tích lũy ngay tại giảng đường',job.campusTips]].map(([title,body])=>body?`<h3>${title}</h3><p>${body}</p>`:'').join('')}
    <h3>Kỹ năng cốt lõi</h3>${skills(job)}
    <div class="actions">${star(job)}<button class="btn primary" data-track="${job.id}">Mở lộ trình 4 năm</button></div>`);
}
