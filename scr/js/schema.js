// Cùng một quy tắc kiểm tra ở trình duyệt, máy chủ và khi đọc bản sao lưu.
function emptyBook() {
  return { schema: 1, target: null, favorites: [], tasks: {}, notes: {},
    draft: null, history: [], updated: null };
}
function taskKeys(job) {
  return job.phases.flatMap((phase,p) => phase.tasks.map((_,t) => `p${p}_t${t}`));
}
function validBook(book) {
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const hasKeys = (x,keys) => object(x) && Object.keys(x).length === keys.length && keys.every(k=>Object.hasOwn(x,k));
  const job = id => careersData.find(c => c.id === id);
  const validTime = t => typeof t === 'string' && t.length === 24 &&
    Number.isFinite(Date.parse(t)) && new Date(t).toISOString() === t;
  const unique = arr => Array.isArray(arr) && new Set(arr).size === arr.length;
  function answers(a) {
    return Array.isArray(a) && a.length <= quizQuestions.length &&
      a.every((trait,i) => quizQuestions[i].options.some(o => o.trait === trait));
  }
  if (!hasKeys(book,Object.keys(emptyBook()))) return false;
  const {target,favorites,tasks,notes,draft,history,updated} = book;
  return Boolean((target === null || job(target)) && unique(favorites) && favorites.every(job) &&
    object(tasks) && Object.entries(tasks).every(([id,a]) => job(id) && unique(a) && a.every(k => taskKeys(job(id)).includes(k))) &&
    object(notes) && Object.entries(notes).every(([id,n]) => job(id) && typeof n === 'string' && n.length <= 2000) &&
    (draft === null || (hasKeys(draft,['index','answers']) && answers(draft.answers) &&
      Number.isInteger(draft.index) && draft.index >= 0 && draft.index < quizQuestions.length && draft.index <= draft.answers.length)) &&
    Array.isArray(history) && history.length <= 30 && history.every(h =>
      hasKeys(h,['at','answers']) && validTime(h.at) && answers(h.answers) && h.answers.length === quizQuestions.length) &&
    (updated === null || validTime(updated)));
}
