const traitDescriptions = {
  sang_tao: {
    label: "Sáng tạo & Diễn đạt ngôn từ",
    summary: "Bạn nhạy bén với câu chữ, giàu ý tưởng mới mẻ và có khả năng biến thông tin khô khan thành nội dung giàu cảm xúc."
  },
  giao_tiep: {
    label: "Kết nối & Truyền đạt trước đám đông",
    summary: "Bạn tự tin khi tương tác với mọi người, có khả năng thuyết phục, dẫn dắt thảo luận và tổ chức hoạt động tập thể."
  },
  nghien_cuu: {
    label: "Phân tích & Tư duy hệ thống",
    summary: "Bạn cẩn trọng, thích đào sâu bản chất vấn đề, biết cách thu thập dữ liệu và lập luận dựa trên bằng chứng thực tế."
  },
  thau_hieu: {
    label: "Thấu cảm & Gắn kết con người",
    summary: "Bạn tinh tế trong việc lắng nghe, dễ nắm bắt tâm lý người khác và có mong muốn tạo ra giá trị hỗ trợ cộng đồng."
  }
};
// "viet_lach" cùng nhóm với sáng tạo ngôn từ, chỉ tính 1 lần cho mỗi nghề.
// Mỗi lựa chọn hợp với nhóm chính đóng góp 3 điểm, nhóm tiếp theo 2 và nhóm cuối 1.
function resultFor(answers) {
  const traits = Object.keys(traitDescriptions).map(id=>({id,...traitDescriptions[id],count:answers.filter(t=>t===id).length})).sort((a,b)=>b.count-a.count);
  const jobs = careersData.map(job=>{
    const groups = [...new Set(job.targetTraits.map(t=>t==='viet_lach'?'sang_tao':t))];
    const points = groups.reduce((sum,g,i)=>sum+(3-i)*traits.find(t=>t.id===g).count,0);
    return {job, points};
  }).sort((a,b)=>b.points-a.points);
  return {traits,jobs};
}
function quizPage(index) {
  if (index !== undefined && book.history[index]) return resultPage(book.history[index]);
  if (!book.draft && book.history.length) return resultPage(book.history[0]);
  const draft = book.draft || {index:0,answers:[]};
  const i = draft.index, n = quizQuestions.length, q = quizQuestions[i];
  page.innerHTML = `<div class="quiz">
    <div class="page-title"><h1>Bạn hợp với môi trường làm việc nào?</h1>
      <p>Chọn phương án gần với phản ứng tự nhiên của bạn nhất qua ${n} tình huống thực tế.</p></div>
    <div class="panel quiz-card">
      <div class="apart"><b class="green">Câu ${i+1} / ${n}</b><span class="status" data-status></span></div>
      <progress max="${n}" value="${draft.answers.length}" aria-label="Số câu đã trả lời"></progress>
      <fieldset><legend>${q.title}</legend>
        ${q.options.map(o=>`<label class="option"><input type="radio" name="answer" value="${o.trait}" ${draft.answers[i]===o.trait?'checked':''}><span>${o.text}</span></label>`).join('')}
      </fieldset>
      <div class="apart"><button id="prev" class="btn outline" ${i?'':'disabled'}>Quay lại</button>
        <button id="next" class="btn primary" ${draft.answers[i]?'':'disabled'}>${i===n-1?'Xem kết quả':'Tiếp theo'}</button></div>
    </div>
    ${book.history.length ? '<a href="#saved" class="text-link">Xem lịch sử trắc nghiệm</a>' : ''}
  </div>`;
  $('fieldset').onchange = e=>{
    draft.answers[i] = e.target.value;
    book.draft = draft;
    $('.quiz-card progress').value = draft.answers.length;
    $('#next').disabled = false;
    saveBook();
  };
  function move(step) {
    draft.index+=step; book.draft=draft; saveBook(); render(false);
    if ($('.quiz-card').getBoundingClientRect().top < 75) $('.quiz-card').scrollIntoView({block:'start'});
    ($('fieldset input:checked') || $('fieldset input')).focus({preventScroll:true});
  }
  $('#prev').onclick = ()=>move(-1);
  $('#next').onclick = ()=>{
    if (!draft.answers[i]) return;
    if (i<n-1) return move(1);
    book.history.unshift({at:new Date().toISOString(),answers:draft.answers.slice()});
    book.history = book.history.slice(0,30);
    book.draft = null; saveBook(); render();
  };
}
function startAgain() {
  if (book.draft && book.draft.answers.length && !confirm('Bắt đầu lại bài đang làm? Các kết quả đã hoàn thành vẫn được giữ.')) return;
  book.draft = {index:0,answers:[]}; saveBook();
  if (location.hash==='#quiz') render(); else location.hash='quiz';
}
function resultPage(entry) {
  const {traits,jobs} = resultFor(entry.answers);
  const top = jobs[0].job;
  const best = traits.filter(t=>t.count===traits[0].count);
  page.innerHTML = `<div class="apart heading"><div><span class="kicker">Trắc nghiệm ngày ${formatTime(entry.at)}</span><h1>Gợi ý nghề nghiệp của bạn</h1></div>
    <button class="btn outline" data-action="restart">Làm lại trắc nghiệm</button></div>
    <div class="panel result">
      <div class="apart"><span class="kicker">${top.category}</span>${star(top)}</div>
      <h2>${top.title}</h2><p>${top.description}</p>
      <p><b>Lương tham khảo</b> ${top.salary}</p>${skills(top)}
      <div class="actions"><button class="btn primary" data-track="${top.id}">${icon('route')} Xem lộ trình 4 năm</button>
        <button class="btn outline" data-detail="${top.id}">Chi tiết nghề</button></div>
    </div>
    <div class="panel breakdown">
      <h3>Thế mạnh nổi bật</h3>
      ${best.map(t=>`<p><b>${t.label}.</b> ${t.summary}</p>`).join('')}
      ${traits.map(t=>`<div class="trait"><span>${t.label}</span><progress max="${quizQuestions.length}" value="${t.count}" aria-label="${t.label}"></progress><b>${t.count}/${quizQuestions.length}</b></div>`).join('')}
      <details><summary>Cách tính kết quả</summary>
        <p>Mỗi đáp án thuộc một trong bốn nhóm thế mạnh. Với mỗi nghề, câu trả lời trùng với nhóm ưu tiên thứ nhất được 3 điểm, nhóm thứ hai được 2 điểm, nhóm thứ ba được 1 điểm. Viết lách thuộc nhóm sáng tạo.</p>
        <p>Nghề trên đạt ${jobs[0].points}/${quizQuestions.length*3} điểm. ${jobs[1].points===jobs[0].points?'Có nhiều nghề đồng điểm, sắp xếp theo thứ tự trong thư viện. ':''}Kết quả chỉ để tham khảo. Bạn tự chọn nghề muốn theo dõi.</p>
      </details>
      <details><summary>Xem lại ${entry.answers.length} câu trả lời</summary>
        ${entry.answers.map((a,i)=>`<p><b>${i+1}. ${quizQuestions[i].title}</b><br>${quizQuestions[i].options.find(o=>o.trait===a).text}</p>`).join('')}
      </details>
    </div>
    <h2 class="block-title">Các hướng đi khác</h2>
    <div class="grid">${jobs.slice(1,4).map(x=>jobCard(x.job)).join('')}</div>`;
}
