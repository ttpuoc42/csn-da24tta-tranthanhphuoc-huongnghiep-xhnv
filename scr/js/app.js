if ('scrollRestoration' in history) history.scrollRestoration='manual';
const page = $('#page');
const modal = $('#modal');
let toastTimer, ready = false;
const labels = {home:'Trang chủ',quiz:'Trắc nghiệm',careers:'Thư viện nghề',roadmap:'Lộ trình 4 năm',saved:'Sổ tay của tôi'};
const route = () => location.hash.slice(1).split('/')[0] || 'home';
function toast(message) {
  const node = $('#toast');
  node.textContent = message; node.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>node.hidden=true,3200);
}
function openDialog(html) {
  $('#detail').innerHTML = html; modal.showModal(); modal.scrollTop = 0;
}
modal.addEventListener('click',e=>{if(e.target===modal) modal.close();});
function toggleMenu(show) {
  $('#menu').classList.toggle('visible',show);
  $('.menu-toggle').setAttribute('aria-expanded',show);
}
function render(scroll=true) {
  if (!ready) return;
  const section = Object.hasOwn(labels,route()) ? route() : 'home';
  const arg = location.hash.split('/')[1];
  document.title = labels[section] + ' | Sổ tay hướng nghiệp XHNV';
  if (scroll) {modal.close();toggleMenu(false);}
  document.querySelectorAll('header a').forEach(a=>{
    if (a.hash==='#'+section && !a.classList.contains('brand')) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $('#home').hidden = section!=='home';
  page.hidden = section==='home'; page.className='wrap page '+section;
  page.innerHTML='';
  if (section==='home') {
    $('#start').innerHTML = icon('compass')+(book.draft?'Tiếp tục trắc nghiệm':book.history.length?'Xem kết quả của tôi':'Tìm nghề phù hợp');
    $('#job-count').textContent=careersData.length;
    $('#group-count').textContent=groups.length;
  }
  if (section==='careers') careersPage();
  if (section==='roadmap') roadmapPage(arg);
  if (section==='saved') notebookPage();
  if (section==='quiz') quizPage(/^\d+$/.test(arg)?Number(arg):undefined);
  setStatus(statusMessage);
  if (scroll) { window.scrollTo(0,0); $('#main').focus({preventScroll:true}); }
}
const actions={
  close:()=>modal.close(), restart:startAgain, backup:exportBook, restore:()=>$('#upload').click(),
  retry:send, server:()=>resolveConflict(false), mine:()=>resolveConflict(true), print:()=>window.print(),
  'clear-search':()=>{filter='all';query='';careersPage();$('#search').focus();},
  reload:()=>location.reload()
};
document.addEventListener('click',e=>{
  const el = e.target.closest('button,a');
  if (!e.target.closest('#menu,.menu-toggle')) toggleMenu(false);
  if (!el) return;
  if (el.classList.contains('menu-toggle')) {toggleMenu(!$('#menu').classList.contains('visible')); return;}
  if (el.matches('a')) {
    toggleMenu(false);
    if (el.hash==='#main') { e.preventDefault(); $('#main').focus(); }
    if (el.hash==='#careers') {filter='all';query='';}
    if (el.hash && el.hash===location.hash) render();
    return;
  }
  const {action,filter:group,fav,detail,track}=el.dataset;
  if (action) actions[action]?.();
  if (group) { filter=group; listJobs(); }
  if (fav) toggleFav(fav);
  if (detail) detailJob(byId(detail));
  if (track) chooseCareer(track);
});
window.addEventListener('keydown',e=>{ if (e.key==='Escape') toggleMenu(false); });
window.addEventListener('hashchange',()=>render());
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
async function init() {
  try {
    await loadBook();
  } catch {
    warning(remote?'Chưa mở được sổ tay trên máy chủ. Kiểm tra kết nối rồi tải lại trang.':'Không đọc được sổ tay cũ. Hãy chọn một bản sao JSON để khôi phục.',remote?'<button data-action="reload">Tải lại</button>':'<button data-action="restore">Chọn bản sao</button>');
    if (remote) return;
    $('#home').hidden=true;
    page.hidden=false;
    page.innerHTML='<input id="upload" type="file" accept=".json" hidden>';
    $('#upload').onchange=async e=>{ await importBook(e); if(book.updated) location.reload(); };
    return;
  }
  ready = true; render();
}
init();
