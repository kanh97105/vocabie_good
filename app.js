// Vocabie - app ôn từ vựng chạy trực tiếp bằng trình duyệt
// Em có thể thay SAMPLE_WORDS bằng danh sách đầy đủ của mình sau này.

const SAMPLE_WORDS = [
  {word:'diary', meaning:'nhật ký', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'d_a_y', hint:'A book where you record daily thoughts.'},
  {word:'army', meaning:'quân đội', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'a_m_', hint:"A country's armed forces on land."},
  {word:'resistance war', meaning:'cuộc kháng chiến', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'r_s_s_a_c_ w_r', hint:'A war fighting against an invading force.'},
  {word:'account', meaning:'câu chuyện', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'a_c_u_t', hint:'A written or spoken story of an event.'},
  {word:'duty', meaning:'nghĩa vụ', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'d_t_', hint:'Something you must do because of responsibility.'},
  {word:'publish', meaning:'xuất bản', partOfSpeech:'verb', topic:'Unit 1: Life stories we admire', missingLetterForm:'p_b_i_h', hint:'To print and release a book or article.'},
  {word:'translate into', meaning:'dịch sang', partOfSpeech:'phrase', topic:'Unit 1: Life stories we admire', missingLetterForm:'t_a_s_a_e i_t_', hint:'To change words from one language to another.'},
  {word:'national hero', meaning:'anh hùng dân tộc', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'n_t_o_a_ h_r_', hint:'A person honored by a whole nation for bravery.'},
  {word:'youth', meaning:'tuổi trẻ', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'y_u_h', hint:'The period of being young.'},
  {word:'genius', meaning:'thiên tài', partOfSpeech:'noun', topic:'Unit 1: Life stories we admire', missingLetterForm:'g_n_u_', hint:'A person with very high intelligence or talent.'}
];

function repairEncoding(value){
  let text=String(value??'');
  for(let i=0;i<2 && /[ÃÂâ]/.test(text);i++){
    const protectedChars=[];
    const safeText=text.replace(/[^\x00-\xFF]/g,char=>{ protectedChars.push(char); return `\u0000${protectedChars.length-1}\u0000`; });
    try{
      let repaired=decodeURIComponent(escape(safeText));
      repaired=repaired.replace(/\u0000(\d+)\u0000/g,(_,index)=>protectedChars[Number(index)]);
      if(repaired===text) break;
      text=repaired;
    }catch(error){ break; }
  }
  return text;
}
function repairVocabulary(list){ return list.map(item=>Object.fromEntries(Object.entries(item).map(([key,value])=>[key,Array.isArray(value)?value.map(repairEncoding):repairEncoding(value)]))); }
let words = repairVocabulary([...(window.FULL_VOCABULARY || SAMPLE_WORDS)]);
let state = {mode:'quiz', selectedModes:['quiz'], randomMode:true, count:10, unit:'all', pairMode:false, pairUnits:[], wrongOnly:false, selectedWords:[], bankUnit:'all', bankSearch:'', queue:[], questionModes:[], index:0, score:0, correct:0, wrong:0, streak:0, bestStreak:0, hinted:false, wrongWords:[], answered:false};
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function showScreen(id){ $$('.screen').forEach(x=>x.classList.remove('active')); $('#'+id).classList.add('active'); window.scrollTo({top:0,behavior:'smooth'}); }
function goHome(){ state.selectedWords=[]; state.bankUnit='all'; state.bankSearch=''; state.unit='all'; if($('#unitSelect')) $('#unitSelect').value='all'; if($('#bankSearch')) $('#bankSearch').value=''; updateSelectedSummary(); showScreen('homeScreen'); }
function shuffle(arr){ return [...arr].sort(()=>Math.random()-.5); }
function escapeHTML(value){ return String(value).replace(/[&<>'"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function normalize(value){ return String(value).trim().toLowerCase().replace(/[’']/g,"'").replace(/\s+/g,' '); }
function normalizeAnswer(value){
  const normalized=normalize(value);
  return normalized==='affortable'?'affordable':normalized;
}
function units(){ return [...new Set(words.map(w=>w.topic).filter(Boolean))]; }
function populateUnits(){ $('#totalWords').textContent=words.length; $('#unitSelect').innerHTML='<option value="all">Tất cả từ vựng</option>'+units().map(u=>`<option value="${escapeHTML(u)}">${escapeHTML(u)} · ${words.filter(w=>w.topic===u).length} từ</option>`).join(''); fillPairUnits(); renderBank(); }
function getWrongWords(){ return JSON.parse(localStorage.getItem('vocabieWrongWords')||'[]'); }
function updateHomeStats(){
  $('#learnedWords').textContent=Number(localStorage.getItem('vocabieLearned')||0); $('#bestScore').textContent=(localStorage.getItem('vocabieBest')||0)+'%'; const streak=$('#topStreak')||$('#streakPill b'); if(streak) streak.textContent=state.streak;
  const wrong=getWrongWords(); const button=$('#homeReviewWrongButton'); if(button){ button.disabled=!wrong.length; $('#wrongReviewTitle').textContent=wrong.length?`Em đang có ${wrong.length} từ cần ôn lại`:'Chưa có từ nào cần ôn lại'; $('#wrongReviewText').textContent=wrong.length?'Những từ em từng làm sai đã được lưu tự động.':'Các từ em làm sai sẽ tự động được lưu ở đây.'; } updateHistoryCard();
}
function markLearned(word){ const key='vocabieLearnedWords'; const set=new Set(JSON.parse(localStorage.getItem(key)||'[]')); set.add(word); localStorage.setItem(key,JSON.stringify([...set])); localStorage.setItem('vocabieLearned',set.size); }
function formatSavedTime(value){ return new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value)); }
function saveActiveSession(){
  if(!state.queue.length || state.index>=state.queue.length) return;
  const session={savedAt:Date.now(),queue:state.queue,questionModes:state.questionModes,index:state.index,score:state.score,correct:state.correct,wrong:state.wrong,streak:state.streak,bestStreak:state.bestStreak,selectedModes:state.selectedModes,randomMode:state.randomMode,count:state.count,unit:state.unit,pairMode:state.pairMode,pairUnits:state.pairUnits,wrongOnly:false};
  localStorage.setItem('vocabieActiveSession',JSON.stringify(session)); updateHistoryCard();
}
function updateHistoryCard(){
  const raw=localStorage.getItem('vocabieActiveSession'); const actions=$('#historyActions'); if(!actions)return;
  if(!raw){ $('#historyTitle').textContent='Lịch sử: Chưa có'; $('#historyText').textContent='Khi em dừng giữa chừng, lượt ôn sẽ xuất hiện ở đây.'; actions.classList.add('hidden'); return; }
  try{ const session=JSON.parse(raw); const left=Math.max(0,session.queue.length-session.index); $('#historyTitle').textContent=`Lượt ôn ngày ${formatSavedTime(session.savedAt)}`; $('#historyText').textContent=`Còn ${left} câu · ${session.pairMode?session.pairUnits.join(' + '):'lượt ôn đã chọn'}`; actions.classList.remove('hidden'); }catch(error){ localStorage.removeItem('vocabieActiveSession'); updateHistoryCard(); }
}
function fillPairUnits(){
  const options=units().map(u=>`<option value="${escapeHTML(u)}">${escapeHTML(u)} · ${words.filter(w=>w.topic===u).length} từ</option>`).join('');
  $('#unitASelect').innerHTML=options; $('#unitBSelect').innerHTML=options;
  if(state.pairUnits.length){ $('#unitASelect').value=state.pairUnits[0]||units()[0]; $('#unitBSelect').value=state.pairUnits[1]||units()[1]||units()[0]; }
  else { $('#unitASelect').value=units()[0]||''; $('#unitBSelect').value=units()[1]||units()[0]||''; }
}
function openNormalSetup(){ state.pairMode=false; $('#pairModeNote').classList.add('hidden'); $('#normalUnitOptions').classList.remove('hidden'); showScreen('setupScreen'); }
function openRandomPair(){ if(units().length<2){alert('Kho từ cần ít nhất 2 Unit mới dùng được chế độ này nha!');return;} state.pairMode=true; $('#pairModeNote').classList.remove('hidden'); $('#normalUnitOptions').classList.add('hidden'); fillPairUnits(); showScreen('setupScreen'); }
function resumeSession(){ const raw=localStorage.getItem('vocabieActiveSession'); if(!raw)return; try{ const s=JSON.parse(raw); Object.assign(state,{...s,answered:false}); showScreen('quizScreen'); renderQuestion(); }catch(error){localStorage.removeItem('vocabieActiveSession');updateHistoryCard();} }
function restartSession(){ const raw=localStorage.getItem('vocabieActiveSession'); if(!raw)return; try{ const s=JSON.parse(raw); state.selectedModes=s.selectedModes||['quiz']; state.randomMode=s.randomMode!==false; state.count=s.count||10; state.unit=s.unit||'all'; state.pairMode=!!s.pairMode; state.pairUnits=s.pairUnits||[]; localStorage.removeItem('vocabieActiveSession'); if(state.pairMode){$('#pairModeNote').classList.remove('hidden');$('#normalUnitOptions').classList.add('hidden');fillPairUnits();} startQuiz(); }catch(error){localStorage.removeItem('vocabieActiveSession');updateHistoryCard();} }
function optionsFor(correct){ const others=shuffle(words.filter(w=>w.word!==correct.word)).slice(0,3); return shuffle([correct,...others]); }
function chooseMode(mode){
  if(state.selectedModes.includes(mode)){
    if(state.selectedModes.length===1){ alert('Em chọn ít nhất một hình thức nha!'); return; }
    state.selectedModes=state.selectedModes.filter(x=>x!==mode);
  } else state.selectedModes.push(mode);
  state.mode=state.selectedModes[0]; $$('.mode-card').forEach(b=>b.classList.toggle('selected',state.selectedModes.includes(b.dataset.mode)));
}
function buildQuestionModes(total){
  const modes=state.randomMode?shuffle(state.selectedModes):[...state.selectedModes];
  const base=Math.floor(total/modes.length);
  const remainder=total%modes.length;
  const extras=state.randomMode?shuffle(modes).slice(0,remainder):modes.slice(0,remainder);
  const plan=modes.flatMap(mode=>Array(base+(extras.includes(mode)?1:0)).fill(mode));
  return state.randomMode?shuffle(plan):plan;
}
function openBank(){ renderBank(); showScreen('bankScreen'); }
function selectedSet(){ return new Set(state.selectedWords); }
function renderBank(){
  const tabs=[{value:'all',label:'Tất cả',count:words.length},...units().map(u=>({value:u,label:u.split(':')[0],count:words.filter(w=>w.topic===u).length}))];
  const tabHtml=tabs.map(t=>`<button class="unit-tab ${state.bankUnit===t.value?'active':''}" data-bank-unit="${escapeHTML(t.value)}"><span>${escapeHTML(t.label)}</span><b>${t.count}</b></button>`).join('');
  $('#unitTabs').innerHTML=tabHtml;
  $$('#unitTabs .unit-tab').forEach(b=>b.onclick=()=>{state.bankUnit=b.dataset.bankUnit;renderBank();});
  const q=normalize(state.bankSearch); const visible=words.filter(w=>(state.bankUnit==='all'||w.topic===state.bankUnit)&&(!q||normalize(w.word).includes(q)||normalize(w.meaning).includes(q)));
  const chosen=selectedSet(); $('#bankList').innerHTML=visible.length?visible.map((w,i)=>`<label class="vocab-row"><input type="checkbox" data-vocab-word="${escapeHTML(w.word)}" ${chosen.has(w.word)?'checked':''}/><span class="vocab-check"></span><span class="vocab-main"><b>${escapeHTML(w.word)}</b><small>${escapeHTML(w.partOfSpeech||'')} · ${escapeHTML(w.meaning)}</small></span><span class="vocab-unit">${escapeHTML((w.topic||'').replace(/^Unit \d+:\s*/,''))}</span></label>`).join(''):'<div class="empty-bank">Không tìm thấy từ nào phù hợp nè.</div>';
  $$('#bankList input[data-vocab-word]').forEach(input=>{
    input.onchange=()=>{
      if(input.checked) state.selectedWords=[...new Set([...state.selectedWords,input.dataset.vocabWord])];
      else state.selectedWords=state.selectedWords.filter(w=>w!==input.dataset.vocabWord);
      $('#bankCountLabel').textContent=`${$$('#bankList input[data-vocab-word]').length} từ đang hiện · ${state.selectedWords.length} từ đã chọn`;
      updateSelectedSummary();
    };
    const label=input.closest('.vocab-row');
    label.onpointerdown=()=>{
      label.scrollBeforeClick={windowY:window.scrollY,bankTop:$('#bankList').scrollTop};
    };
    label.onclick=e=>{
      e.preventDefault();
      input.checked=!input.checked;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      const scroll=label.scrollBeforeClick;
      if(scroll){
        window.scrollTo({top:scroll.windowY,left:window.scrollX,behavior:'instant'});
        $('#bankList').scrollTop=scroll.bankTop;
      }
    };
  });
  $('#bankCountLabel').textContent=`${visible.length} từ đang hiện · ${state.selectedWords.length} từ đã chọn`; updateSelectedSummary();
}
function updateSelectedSummary(){ const n=state.selectedWords.length; $('#selectedSummary').textContent=`${n} từ đã chọn`; $('#selectedWordsNote').textContent=n?`Đang chọn ${n} từ riêng để ôn.`:'Hoặc vào Kho từ vựng để tick từng từ muốn ôn.'; }
function studySelected(){ if(!state.selectedWords.length){alert('Em tick ít nhất một từ trước nha!');return;} state.unit='selected'; state.pairMode=false; $('#pairModeNote').classList.add('hidden'); $('#normalUnitOptions').classList.remove('hidden'); showScreen('setupScreen'); }
function startQuiz(){
  let pool=state.pairMode?words.filter(w=>state.pairUnits.includes(w.topic)):(state.unit==='selected'?words.filter(w=>state.selectedWords.includes(w.word)):(state.unit==='all'?words:words.filter(w=>w.topic===state.unit)));
  if(state.pairMode){ const a=$('#unitASelect')?.value,b=$('#unitBSelect')?.value; if(a===b){alert('Em chọn hai Unit khác nhau nha!');return;} state.pairUnits=[a,b].filter(Boolean); pool=words.filter(w=>state.pairUnits.includes(w.topic)); }
  if(state.wrongOnly){ const old=JSON.parse(localStorage.getItem('vocabieWrongWords')||'[]'); pool=pool.filter(w=>old.includes(w.word)); }
  if(!pool.length){ alert('Chưa có từ nào trong lựa chọn này nè. Em bỏ “Chỉ ôn lại những từ sai” hoặc chọn Unit khác nha!'); return; }
  state.queue=shuffle(pool).slice(0,Math.min(state.count,pool.length)); state.questionModes=buildQuestionModes(state.queue.length); state.index=0;state.score=0;state.correct=0;state.wrong=0;state.bestStreak=0;state.hinted=false;state.wrongWords=[];state.answered=false; showScreen('quizScreen'); renderQuestion();
}
function renderQuestion(){
  const item=state.queue[state.index]; state.mode=state.questionModes[state.index]||state.selectedModes[0]; state.hinted=false;state.answered=false; saveActiveSession();
  $('#progressText').textContent=`Câu ${state.index+1}/${state.queue.length}`; $('#progressBar').style.width=`${((state.index)/state.queue.length)*100}%`; $('#liveScore').textContent=state.score;
  const labels={quiz:'TRẮC NGHIỆM',match:'GHÉP CẶP',type:'ĐIỀN TỪ THEO NGHĨA',missing:'ĐIỀN CHỮ CÒN THIẾU'}; $('#questionType').textContent=labels[state.mode]; $('#feedback').className='feedback'; $('#feedback').textContent=''; $('#nextButton').classList.add('hidden'); $('#hintButton').disabled=false; $('#hintCost').textContent='-1';
  if(state.mode==='quiz') renderQuiz(item); else if(state.mode==='match') renderMatch(item); else if(state.mode==='type') renderType(item); else renderMissing(item);
}
function renderQuiz(item){ $('#questionContent').innerHTML=`<p class="question-prompt">Từ nào có nghĩa là…</p><div class="meaning-bubble">${escapeHTML(item.meaning)}</div><div class="options-grid">${optionsFor(item).map(x=>`<button class="option-button" data-answer="${escapeHTML(x.word)}">${escapeHTML(x.word)}</button>`).join('')}</div>`; $$('.option-button').forEach(b=>b.onclick=()=>answer(b.dataset.answer,item.word,b)); }
function renderMatch(item){ const pairs=shuffle([item,...shuffle(words.filter(w=>w.word!==item.word)).slice(0,3)]); $('#questionContent').innerHTML=`<p class="question-prompt">Hãy chọn nghĩa đúng của từ này</p><h3 class="question-word">${escapeHTML(item.word)}</h3><div class="options-grid">${pairs.map(x=>`<button class="option-button" data-answer="${escapeHTML(x.meaning)}">${escapeHTML(x.meaning)}</button>`).join('')}</div>`; $$('.option-button').forEach(b=>b.onclick=()=>answer(b.dataset.answer,item.meaning,b)); }
function renderType(item){ $('#questionContent').innerHTML=`<p class="question-prompt">Điền từ tiếng Anh có nghĩa là</p><div class="meaning-bubble">${escapeHTML(item.meaning)}</div><input class="input-answer" id="answerInput" autocomplete="off" placeholder="gõ câu trả lời…" /><button class="primary-button" style="display:block;margin:auto" id="submitAnswer">Kiểm tra <span>✓</span></button>`; $('#answerInput').focus(); $('#submitAnswer').onclick=()=>answer($('#answerInput').value,item.word); $('#answerInput').onkeydown=e=>{if(e.key==='Enter') $('#submitAnswer').click()}; }
function renderMissing(item){ $('#questionContent').innerHTML=`<p class="question-prompt">Khôi phục từ còn thiếu chữ</p><div class="masked-word">${escapeHTML(item.missingLetterForm||maskWord(item.word))}</div><input class="input-answer" id="answerInput" autocomplete="off" placeholder="điền từ hoàn chỉnh…" /><button class="primary-button" style="display:block;margin:auto" id="submitAnswer">Kiểm tra <span>✓</span></button>`; $('#answerInput').focus(); $('#submitAnswer').onclick=()=>answer($('#answerInput').value,item.word); $('#answerInput').onkeydown=e=>{if(e.key==='Enter') $('#submitAnswer').click()}; }
function maskWord(word){ return word.split('').map((c,i)=>c===' '||i%3===0?c:'_').join(''); }
function answer(given,expected,button){ if(state.answered)return; state.answered=true; const good=normalizeAnswer(given)===normalizeAnswer(expected); const fb=$('#feedback'); if(button) button.classList.add(good?'correct':'wrong'); if(!good && button){ $$('.option-button').find(b=>normalizeAnswer(b.dataset.answer)===normalizeAnswer(expected))?.classList.add('correct'); }
  if(good){ state.correct++;state.score+=state.hinted?9:10;state.streak++;state.bestStreak=Math.max(state.bestStreak,state.streak);fb.className='feedback good';fb.textContent='Đúng rồi đó! Em giỏi quá ✨';markLearned(expected); }
  else { state.wrong++;state.streak=0;state.wrongWords.push(expected);fb.className='feedback bad';fb.innerHTML=`Chưa đúng rồi, đáp án là <b>${escapeHTML(expected)}</b>`; }
  if(good){ localStorage.setItem('vocabieWrongWords',JSON.stringify(getWrongWords().filter(w=>normalize(w)!==normalize(expected)))); } else { localStorage.setItem('vocabieWrongWords',JSON.stringify([...new Set([...getWrongWords(), expected])])); } saveActiveSession(); updateHomeStats(); const streak=$('#topStreak')||$('#streakPill b'); if(streak) streak.textContent=state.streak; $('#liveScore').textContent=state.score; $('#nextButton').classList.remove('hidden'); $('#hintButton').disabled=true;
}
function giveHint(){ if(state.answered)return; const item=state.queue[state.index]; const fb=$('#feedback'); state.hinted=true;fb.className='feedback';fb.textContent=`Gợi ý: ${item.hint||'Hãy nhớ lại từ trong Unit này nhé.'}`; $('#hintButton').disabled=true; }
function nextQuestion(){ if(state.index<state.queue.length-1){state.index++;renderQuestion();}else finishQuiz(); }
function finishQuiz(){ localStorage.removeItem('vocabieActiveSession'); const percent=Math.round(state.score/(state.queue.length*10)*100); $('#finalScore').textContent=percent+'%';$('#correctCount').textContent=state.correct;$('#wrongCount').textContent=state.wrong;$('#resultStreak').textContent=state.bestStreak; $('#resultMessage').textContent=percent>=80?'Quá xịn! Giữ phong độ này nha ✨':percent>=50?'Ổn áp đó, mình ôn thêm một lượt nữa là nhớ hơn nè.':'Không sao hết, sai để mình biết chỗ cần ôn mà ♡'; const old=Number(localStorage.getItem('vocabieBest')||0);if(percent>old)localStorage.setItem('vocabieBest',percent);updateHomeStats();showScreen('resultScreen'); }

$('#startButton').onclick=openNormalSetup; $('#randomPairButton').onclick=openRandomPair; $('#vocabBankButton').onclick=openBank; $('#vocabBankButtonHome').onclick=openBank; $('#studySelectedButton').onclick=studySelected; $('#beginQuizButton').onclick=startQuiz; $('#hintButton').onclick=giveHint; $('#nextButton').onclick=nextQuestion; $('#quitQuiz').onclick=()=>{saveActiveSession();goHome();}; $('#retryButton').onclick=startQuiz; $('#resumeButton').onclick=resumeSession; $('#restartButton').onclick=restartSession;
function startWrongReview(){ const wrong=getWrongWords(); if(!wrong.length){alert('Hiện chưa có từ sai để ôn lại nha!');return;} state.wrongOnly=true; $('#wrongOnly').checked=true; state.unit='all'; $('#unitSelect').value='all'; startQuiz(); }
$('#reviewWrongButton').onclick=startWrongReview; $('#homeReviewWrongButton').onclick=startWrongReview;
$$('[data-go]').forEach(b=>b.onclick=()=>b.dataset.go==='homeScreen'?goHome():showScreen(b.dataset.go)); $('.brand').onclick=e=>{e.preventDefault();goHome();}; $$('#modeList .mode-card').forEach(b=>b.onclick=()=>chooseMode(b.dataset.mode)); $$('#countOptions button').forEach(b=>b.onclick=()=>{$$('#countOptions button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.count=Number(b.dataset.count)}); $('#unitSelect').onchange=e=>state.unit=e.target.value; $('#wrongOnly').onchange=e=>state.wrongOnly=e.target.checked; $('#randomMode').onchange=e=>state.randomMode=e.target.checked; $('#themeButton').onclick=()=>document.body.classList.toggle('cool-mode'); window.addEventListener('beforeunload',saveActiveSession);
$('#bankSearch').oninput=e=>{state.bankSearch=e.target.value;renderBank();}; $('#selectAllVisible').onclick=()=>{ const q=normalize(state.bankSearch); const visible=words.filter(w=>(state.bankUnit==='all'||w.topic===state.bankUnit)&&(!q||normalize(w.word).includes(q)||normalize(w.meaning).includes(q))); state.selectedWords=[...new Set([...state.selectedWords,...visible.map(w=>w.word)])];renderBank(); }; $('#clearSelected').onclick=()=>{state.selectedWords=[];renderBank();};
populateUnits();updateHomeStats();updateSelectedSummary();

// Cho phép nạp thêm dữ liệu JSON khi em muốn dùng toàn bộ 349 từ.
// Cách dùng trong Console: window.loadVocabulary([{word:'...', meaning:'...', ...}])
window.loadVocabulary=function(newWords){ if(!Array.isArray(newWords)||!newWords.length) return alert('Dữ liệu phải là một mảng JSON các từ vựng.'); words=repairVocabulary(newWords.map(w=>({...w,word:String(w.word||'').trim(),meaning:String(w.meaning||'').trim()}))).filter(w=>w.word&&w.meaning);populateUnits();alert(`Đã nạp ${words.length} từ vựng!`); };
