(() => {
  'use strict';
  const days = window.WORD_DAYS;
  const root = document.getElementById('app');
  const storageKey = 'ielts-word-studio-v1';
  const weekNames = ['第一个七天', '第二个七天', '第三个七天', '第四个七天', '第五个七天', '第六个七天', '第七个七天'];
  const descriptions = ['从日常生活出发，建立英语基础。', '拓展居住、旅行、教育与文化词汇。', '用常用动作和场景词表达自己。', '走进科技、社会与雅思图表话题。', '连接生活场景与基础学术表达。', '从教育、就业和城市发展学会分析社会现象。', '解读研究数据，辨析因果关系，评价证据并综合论点。'];
  const accents = ['#6854cd', '#319886', '#ca8b3c', '#5b85c9', '#bc6e96', '#367e9a', '#995d42'];
  const tints = ['#eeebfc', '#e8f5f0', '#fbf1e2', '#eaf0fb', '#f9eaf3', '#e4f3f8', '#faeee4'];
  // Quiz answers store word indices. Keep earlier lessons available in exports
  // without applying their scores or drafts to the revised word lists.
  function upgradeLessons(record) {
    if (record.academicWeeks === 1) return record;
    for (let id = 36; id <= 49; id++) {
      const state = record.days[id];
      if (!state) continue;
      if (state.studied.length || state.tests.length || state.quiz || state.cursor || Object.keys(state.drafts).length) {
        record.previousWeeks ||= {};
        record.previousWeeks[id] = state;
      }
      delete record.days[id];
    }
    record.academicWeeks = 1;
    return record;
  }
  let progress = {version: 1, days: {}, lastDay: 1};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.version === 1 && saved.days && typeof saved.days === 'object') progress = upgradeLessons(saved);
  } catch { document.getElementById('storage-status').textContent = ' 当前浏览器无法读取学习记录。'; }
  upgradeLessons(progress);
  let exerciseIndex = 0;
  let freeWriting = false;
  let toastTimer;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const normalise = text => text.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  const normaliseSentence = text => normalise(text).replace(/[.!?,;:"']/g, '');
  const dayState = id => progress.days[id] ||= {studied: [], cursor: 0, drafts: {}, tests: [], quiz: null};
  const percentage = (a, b) => b ? Math.round(a / b * 100) : 0;
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
    catch { document.getElementById('storage-status').textContent = ' 保存失败，请导出学习记录备份。'; }
  }
  function toast(message) {
    const element = document.getElementById('toast');
    element.textContent = message;
    element.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.style.display = 'none', 3600);
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) return toast('此浏览器暂不支持朗读，请使用支持语音的浏览器。');
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = .8;
    utterance.onerror = () => toast('语音暂不可用，请检查设备的英语语音设置。');
    speechSynthesis.speak(utterance);
  }
  function breadcrumb(week, day) {
    return `<div class="breadcrumb"><a href="#home">学习计划</a><span>/</span><a href="#week/${week}">${weekNames[week-1]}</a>${day ? `<span>/</span><span>第${day}天</span>` : ''}</div>`;
  }
  function home() {
    const studied = days.reduce((total, day) => total + dayState(day.day).studied.length, 0);
    const tested = days.filter(day => dayState(day.day).tests.length).length;
    const mastered = days.reduce((total, day) => {
      const tests = dayState(day.day).tests.filter(test => !test.retry);
      const latest = tests.at(-1);
      return total + (latest?.answers.filter(answer => answer.correct).length || 0);
    }, 0);
    root.innerHTML = `<section class="hero"><div><span class="eyebrow">YOUR DAILY ENGLISH PRACTICE</span><h1>每天30词，<br>让英语一点点成为习惯。</h1><p>拆音节，读例句，试着用英语表达。<br>最后用一次默写，看看自己记住了多少。</p></div><div class="hero-art" aria-hidden="true"><div class="mini-word"><strong>progress</strong><span>prog · ress</span></div><div class="art-bubble">✦</div><div class="art-tag">每一步，都算进步</div></div></section><section class="summary-row"><div class="stat"><div><b>${studied}<small>已学习 / ${days.length*30}词</small></b></div><span class="stat-icon">✓</span></div><div class="stat"><div><b>${tested}<small>已测验 / ${days.length}天</small></b></div><span class="stat-icon">▤</span></div><div class="stat"><div><b>${mastered}<small>最近整日默写答对词数</small></b></div><span class="stat-icon">Aa</span></div></section><div class="section-title"><h2>选择你的七天计划</h2><span>每周7天 · 每天30词 · 共${days.length*30}词</span></div><div class="week-grid">${weekNames.map((name, i) => {
      const count = days.slice(i*7, i*7+7).reduce((n, day) => n + dayState(day.day).studied.length, 0);
      return `<button class="week-card" data-week="${i+1}" style="--accent:${accents[i]};--tint:${tints[i]}"><span class="week-icon" aria-hidden="true">${['Aa','▧','◈','▥','✦','◎','◇'][i]}</span><h3>${name}</h3><p>${descriptions[i]}</p><div class="meta"><span>第${i*7+1}—${i*7+7}天 · 210词</span><span>${count}/210</span></div><div class="bar"><i style="width:${percentage(count,210)}%"></i></div><span class="enter">进入学习</span></button>`;
    }).join('')}<div class="resume-panel"><h3>${studied ? '继续上次的学习' : '从第一个单词开始'}</h3><p>先熟悉词义和搭配，再练习造句，<br>学完后用默写巩固记忆。</p><a class="primary" href="#day/${progress.lastDay || 1}/learn">${studied ? `继续第${progress.lastDay}天` : '开始第1天'}</a></div></div>`;
    root.querySelectorAll('[data-week]').forEach(button => button.onclick = () => location.hash = `week/${button.dataset.week}`);
  }
  function weekPage(week) {
    root.innerHTML = `${breadcrumb(week)}<section class="page-head"><h1>${weekNames[week-1]}</h1><p>${descriptions[week-1]} 每天学习30词，完成后进入默写检查。</p></section><div class="day-grid">${days.slice((week-1)*7,week*7).map(day => {
      const state = dayState(day.day);
      const fullTests = state.tests.filter(test => !test.retry);
      const latest = fullTests.at(-1);
      return `<article class="day-card"><div><h3>${escape(day.title)}</h3><p>已学 ${state.studied.length}/30${latest ? ` · 最近默写 ${latest.answers.filter(a=>a.correct).length}/30` : ' · 尚未完成整日默写'}</p><div class="bar"><i style="width:${percentage(state.studied.length,30)}%"></i></div></div><a class="primary" href="#day/${day.day}/learn">${state.studied.length ? '继续学习' : '开始学习'}</a></article>`;
    }).join('')}</div>`;
  }
  function dayHeader(day, mode) {
    const state = dayState(day.day);
    return `${breadcrumb(Math.ceil(day.day/7),day.day)}<section class="day-heading"><div><h1>${escape(day.title)}</h1><p>已学习 ${state.studied.length}/30词 · 音节拼读、中文提示造句与默写</p></div><button class="quiet" id="day-sound">朗读当前单词</button></section><nav class="tabs" aria-label="学习步骤">${[['learn','认识单词'],['typing','打字练习'],['write','练习造句'],['quiz','默写检查']].map(([key,label])=>`<a class="${mode===key?'active':''}" href="#day/${day.day}/${key}">${label}</a>`).join('')}</nav>`;
  }
  function wordSidebar(day, index) {
    return `<aside class="word-list" aria-label="今日单词">${day.words.map((word,i)=>`<button class="${i===index?'selected':''}" data-index="${i}">${escape(word.word)}<span>${dayState(day.day).studied.includes(word.word)?'✓':''}</span></button>`).join('')}</aside>`;
  }
  function renderDay(day, mode) {
    const state = dayState(day.day);
    progress.lastDay = day.day;
    state.cursor = Math.max(0,Math.min(29,Number(state.cursor)||0));
    save();
    if (mode === 'quiz') return quizPage(day);
    const index = state.cursor;
    const word = day.words[index];
    root.innerHTML = dayHeader(day,mode) + `<div class="study-layout">${wordSidebar(day,index)}<section class="card"><div class="word-top"><h2 lang="en">${escape(word.word)}</h2><button class="sound" id="speak">听发音</button></div><p class="meaning"><span class="pos">${escape(word.pos)}</span>${escape(word.zh)}</p>${mode==='typing'?typingSection(word,day):mode==='write'?writing(word,day):learning(word)}<div class="card-actions"><button class="quiet" id="previous" ${index===0?'disabled':''}>上一个</button><span class="practice-intro">${index+1} / 30</span><button class="primary" id="next">${mode==='typing'?'完成练习，':mode==='learn'?'记住了，':''}${index===29?'完成本轮':'下一个'}</button></div></section></div>`;
    document.getElementById('speak').onclick = document.getElementById('day-sound').onclick = () => speak(word.word);
    root.querySelectorAll('[data-index]').forEach(button => button.onclick = () => { state.cursor=Number(button.dataset.index); exerciseIndex=0; renderDay(day,mode); });
    document.getElementById('previous').onclick = () => { state.cursor--; exerciseIndex=0; renderDay(day,mode); };
    document.getElementById('next').onclick = () => {
      if (mode==='typing' && !typingComplete(word,day)) return toast('请先完成并检查本词的全部7项打字练习。');
      if (mode==='learn' && !state.studied.includes(word.word)) state.studied.push(word.word);
      save();
      if (index===29) {
        state.cursor=0;
        save();
        toast(mode==='learn'?'本轮学习完成，可以开始造句或默写。':'本轮造句练习完成，可以开始默写。');
        location.hash = `day/${day.day}/${mode==='learn'?'write':'quiz'}`;
      } else { state.cursor++; exerciseIndex=0; renderDay(day,mode); }
    };
    root.querySelectorAll('[data-sentence]').forEach(button=>button.onclick=()=>speak(button.dataset.sentence));
    if (mode==='typing') bindTyping(word,day);
    else if (mode==='write') bindWriting(word,day);
    else { document.getElementById('go-write').onclick = () => location.hash=`day/${day.day}/write`; document.getElementById('go-typing').onclick=()=>location.hash=`day/${day.day}/typing`; }
  }
  function learning(word) {
    return `<div class="syllables" aria-label="音节拆分" lang="en">${word.syllables.map(part=>`<span>${escape(part)}</span>`).join('')}</div><p class="syllable-note">${word.syllables.length}个音节 · 先听完整发音，再跟读</p><h3>常用搭配</h3><div class="phrases">${word.phrases.map(phrase=>`<div class="phrase"><span lang="en">${escape(phrase.en)}</span><small>${escape(phrase.zh)}</small></div>`).join('')}</div><h3>放进句子里记</h3>${word.examples.map(example=>`<div class="example"><p lang="en">${escape(example.en)}</p><small>${escape(example.zh)}</small><button class="text-button" data-sentence="${escape(example.en)}" aria-label="朗读例句">朗读例句</button></div>`).join('')}<button class="primary" id="go-typing" style="margin-top:22px;margin-right:10px">练习单词、搭配和句子打字</button><button class="secondary" id="go-write" style="margin-top:22px">用这个单词造句</button>`;
  }
  function typingTasks(word) {
    return [{label:'单词拼写',en:word.word,zh:word.zh}, ...word.phrases.map((p,i)=>({label:`固定搭配${i+1}`,en:p.en,zh:p.zh})), ...word.examples.slice(0,2).map((e,i)=>({label:`句子${i+1}`,en:e.en,zh:e.zh,sentence:true}))];
  }
  function typingRecord(word,day) {
    const state=dayState(day.day);
    state.typing ||= {};
    state.typing[word.word] ||= {};
    return state.typing[word.word];
  }
  function typingMatches(value,task) {
    const clean=text=>normalise(text).replace(/[.!?]+$/, '');
    return task.sentence ? clean(value)===clean(task.en) : normalise(value)===normalise(task.en);
  }
  function typingComplete(word,day) {
    const record=typingRecord(word,day);
    return typingTasks(word).every((task,i)=>record[i]?.checked && typingMatches(record[i].value||'',task));
  }
  function typingSection(word,day) {
    const record=typingRecord(word,day);
    const tasks=typingTasks(word);
    const count=tasks.filter((task,i)=>record[i]?.checked && typingMatches(record[i].value||'',task)).length;
    return `<h3>动手打字，把单词记牢</h3><p class="practice-intro">输入单词、4个固定搭配和2个完整句子。可以看着英文练习，也可以隐藏英文，按中文提示默写。大小写、首尾空格及句末句号不影响句子评分。</p><div class="card-actions"><strong id="typing-progress">已通过 ${count}/7项</strong><button class="quiet" id="toggle-models">隐藏英文参考</button></div><form id="typing-form">${tasks.map((task,i)=>`<section class="typing-task"><label class="label" for="typing-${i}">${escape(task.label)} · ${escape(task.zh)}</label><p class="typing-model" lang="en">${escape(task.en)}</p><input id="typing-${i}" type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${escape(record[i]?.value||'')}" placeholder="请在这里打字输入${task.sentence?'完整句子':'英文'}"><p id="typing-feedback-${i}" class="typing-feedback" aria-live="polite">${record[i]?.checked && typingMatches(record[i].value||'',task)?'✓ 已通过':''}</p></section>`).join('')}<button type="submit" class="primary">检查全部7项</button><p class="practice-intro">输入内容会自动保存。隐藏参考后仍可重新显示。</p></form>`;
  }
  function bindTyping(word,day) {
    const tasks=typingTasks(word);
    const record=typingRecord(word,day);
    const updateProgress=()=>document.getElementById('typing-progress').textContent=`已通过 ${tasks.filter((task,i)=>record[i]?.checked && typingMatches(record[i].value||'',task)).length}/7项`;
    tasks.forEach((task,i)=>{
      const input=document.getElementById(`typing-${i}`);
      input.oninput=()=>{
        record[i]={value:input.value,checked:false};
        document.getElementById(`typing-feedback-${i}`).textContent='';
        input.removeAttribute('aria-invalid');
        updateProgress();save();
      };
    });
    let hidden=false;
    document.getElementById('toggle-models').onclick=()=>{
      hidden=!hidden;
      root.querySelectorAll('.typing-model').forEach(element=>element.hidden=hidden);
      document.getElementById('toggle-models').textContent=hidden?'显示英文参考':'隐藏英文参考';
    };
    document.getElementById('typing-form').onsubmit=event=>{
      event.preventDefault();
      let firstWrong;
      tasks.forEach((task,i)=>{
        const input=document.getElementById(`typing-${i}`);
        const correct=typingMatches(input.value,task);
        record[i]={value:input.value,checked:correct};
        input.setAttribute('aria-invalid',String(!correct));
        const feedback=document.getElementById(`typing-feedback-${i}`);
        feedback.textContent=correct?'✓ 已通过':input.value.trim()?'拼写还不一致，请逐词对照英文参考修改。':'请先输入这一项。';
        feedback.className='typing-feedback '+(correct?'correct':'incorrect');
        if(!correct && !firstWrong)firstWrong=input;
      });
      updateProgress();save();
      if(firstWrong)firstWrong.focus();
      else toast('本词7项打字练习全部通过！');
    };
  }
  function writing(word,day) {
    const example = word.examples[exerciseIndex];
    const draftKey = `${word.word}:${freeWriting?'free':exerciseIndex}`;
    const draft = dayState(day.day).drafts[draftKey] || '';
    return `<div class="choice-row"><button class="${!freeWriting?'active':''}" id="guided">看中文写英文</button><button class="${freeWriting?'active':''}" id="free">自己造句</button></div><p class="practice-intro">${freeWriting?'用当前单词写一句与你有关的话，再对照参考例句自查。':'根据下面的中文提示，写出英文句子。完成后查看参考答案。'}</p>${freeWriting?'':`<div class="choice-row">${word.examples.map((_,i)=>`<button data-exercise="${i}" class="${i===exerciseIndex?'active':''}">句子${i+1}</button>`).join('')}</div>`}<div class="prompt">${freeWriting?`请用 ${escape(word.word)} 写一句英文。`:escape(example.zh)}</div><label class="label" for="sentence">你的英文句子</label><textarea id="sentence" lang="en" placeholder="在这里写英文句子…">${escape(draft)}</textarea><div class="card-actions"><button class="primary" id="check-sentence">${freeWriting?'自查并看参考':'核对参考答案'}</button><button class="quiet" id="sentence-hint">提示</button></div><div id="sentence-feedback" aria-live="polite"></div>`;
  }
  function bindWriting(word,day) {
    document.getElementById('guided').onclick=()=>{freeWriting=false;renderDay(day,'write');};
    document.getElementById('free').onclick=()=>{freeWriting=true;renderDay(day,'write');};
    root.querySelectorAll('[data-exercise]').forEach(button=>button.onclick=()=>{exerciseIndex=Number(button.dataset.exercise);renderDay(day,'write');});
    const input = document.getElementById('sentence');
    input.oninput=()=>{dayState(day.day).drafts[`${word.word}:${freeWriting?'free':exerciseIndex}`]=input.value;save();};
    document.getElementById('sentence-hint').onclick=()=>{
      const example = word.examples[exerciseIndex];
      document.getElementById('sentence-feedback').innerHTML=`<div class="feedback neutral">试试以 <strong lang="en">${escape(example.en.split(' ').slice(0,3).join(' '))}…</strong> 开头。注意目标词的拼写和句末标点。</div>`;
    };
    document.getElementById('check-sentence').onclick=()=>{
      if (!input.value.trim()) { input.focus(); return toast('请先写一个英文句子。'); }
      const example = word.examples[exerciseIndex];
      const exact = normaliseSentence(input.value)===normaliseSentence(example.en);
      const words = normalise(input.value).match(/[a-z]+/g)||[];
      const hasWord = words.includes(word.word) || words.includes(word.word+'s') || words.includes(word.word+'ed');
      const message = freeWriting ? (hasWord?'已使用目标词。请对照例句检查语序、时态和冠词。':'请检查是否使用了目标词或它的正确变形。') : (exact?'与参考答案一致。':'下面是一种参考表达。若你的句子不同，请检查含义和语法，也可以请老师批改。');
      document.getElementById('sentence-feedback').innerHTML=`<div class="feedback ${exact&&!freeWriting?'good':'neutral'}"><p>${message}</p><p lang="en"><strong>${escape(example.en)}</strong></p><p>${escape(example.zh)}</p><p>自由表达可能有多种正确答案。这里提供参考对照，语法与含义请结合老师反馈检查。</p></div>`;
    };
  }
  function shuffle(items) {
    const result = [...items];
    for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function startQuiz(day, indices, retry=false) {
    dayState(day.day).quiz={order:shuffle(indices), answers:[], startedAt:new Date().toISOString(), retry};
    save();quizPage(day);
  }
  function quizPage(day) {
    const state = dayState(day.day);
    const quiz = state.quiz;
    const header = dayHeader(day,'quiz');
    if(!quiz){
      const latest=state.tests.at(-1);
      root.innerHTML=header+`<section class="quiz card"><span class="eyebrow">SPELLING CHECK</span><h2>今天的30个词，记住了吗？</h2><p class="practice-intro">根据中文释义默写英文单词。系统随机出题，提交后逐词显示结果，最后汇总错词。</p>${latest?`<p class="notice">上次${latest.retry?'错词重练':'整日测验'}答对 ${latest.answers.filter(a=>a.correct).length}/${latest.answers.length}。</p>`:''}<button class="primary" id="start-quiz">开始30词默写</button>${latest?'<button class="quiet" id="last-result" style="margin-left:10px">查看上次结果</button>':''}</section>`;
      document.getElementById('start-quiz').onclick=()=>startQuiz(day,day.words.map((_,i)=>i));
      if(latest)document.getElementById('last-result').onclick=()=>showResults(day,latest);
      document.getElementById('day-sound').hidden=true;
      return;
    }
    if(quiz.answers.length===quiz.order.length){finishQuiz(day);return;}
    const word=day.words[quiz.order[quiz.answers.length]];
    root.innerHTML=header+`<section class="quiz card"><div class="quiz-progress"><span>${quiz.retry?'错词重练':'整日默写'}</span><span>第 ${quiz.answers.length+1} / ${quiz.order.length} 题</span></div><div class="bar"><i style="width:${percentage(quiz.answers.length,quiz.order.length)}%"></i></div><div class="quiz-word"><p>看中文，写英文</p><h2>${escape(word.zh)}</h2><p>${escape(word.pos)}</p><button class="sound" id="quiz-sound">听发音提示</button></div><form id="answer-form"><label for="spelling" class="sr-only">输入英文单词</label><input id="spelling" type="text" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="输入英文单词"><div class="card-actions"><button type="button" class="quiet" id="dont-know">暂时不会</button><button type="submit" class="primary">检查拼写</button></div></form><div id="quiz-feedback" aria-live="polite"></div><p class="notice">按 Enter 提交。大小写与首尾空格不影响评分。</p></section>`;
    document.getElementById('quiz-sound').onclick=document.getElementById('day-sound').onclick=()=>speak(word.word);
    const input=document.getElementById('spelling');
    const answer = skipped => {
      const value=input.value.trim();
      if(!value&&!skipped){input.focus();return toast('请输入单词，或选择“暂时不会”。');}
      const correct=normalise(value)===normalise(word.word);
      quiz.answers.push({index:quiz.order[quiz.answers.length],given:value,correct});
      save();
      document.getElementById('answer-form').querySelectorAll('input,button').forEach(element=>element.disabled=true);
      document.getElementById('quiz-feedback').innerHTML=`<div class="feedback ${correct?'good':'bad'}"><strong>${correct?'拼写正确':'这次还没记牢'}</strong><p lang="en">${escape(word.word)} · ${escape(word.syllables.join(' · '))}</p>${correct?'':`<p>你的答案 ${escape(value||'未作答')}</p>`}</div><button class="primary" id="next-question" style="margin-top:20px">${quiz.answers.length===quiz.order.length?'查看结果':'下一题'}</button>`;
      document.getElementById('next-question').onclick=()=>quizPage(day);
      document.getElementById('next-question').focus();
    };
    document.getElementById('answer-form').onsubmit=event=>{event.preventDefault();answer(false);};
    document.getElementById('dont-know').onclick=()=>answer(true);
  }
  function finishQuiz(day) {
    const state=dayState(day.day);
    const test={...state.quiz,completedAt:new Date().toISOString()};
    state.tests.push(test);
    state.tests=state.tests.slice(-30);
    state.quiz=null;
    save();showResults(day,test);
  }
  function showResults(day,test) {
    const correct=test.answers.filter(a=>a.correct).length;
    const wrong=test.answers.filter(a=>!a.correct).map(a=>a.index);
    root.innerHTML=dayHeader(day,'quiz')+`<section class="quiz card"><div class="result-score"><span class="eyebrow">${test.retry?'REVIEW RESULTS':'YOUR RESULTS'}</span><h2>${test.retry?'错词重练完成':'今日默写完成'}</h2><strong>${correct}<span style="font-size:25px;color:#aba5b8"> / ${test.answers.length}</span></strong><p>正确率 ${percentage(correct,test.answers.length)}% · ${wrong.length?`${wrong.length}个词需要再练`:'全部拼写正确'}</p></div><div class="card-actions">${wrong.length?'<button class="primary" id="retry-wrong">只练本次错词</button>':''}<button class="secondary" id="redo">重新默写30词</button><a class="quiet" href="#week/${Math.ceil(day.day/7)}">返回七天计划</a></div><div class="result-row"><strong>单词与释义</strong><strong>你的答案</strong><strong>结果</strong></div>${test.answers.map(answer=>{
      const word=day.words[answer.index];
      return `<div class="result-row"><div lang="en">${escape(word.word)}<small lang="zh">${escape(word.zh)}</small></div><div>${escape(answer.given||'未作答')}</div><div class="${answer.correct?'correct':'incorrect'}">${answer.correct?'正确':'需复习'}</div></div>`;
    }).join('')}</section>`;
    document.getElementById('day-sound').hidden=true;
    if(wrong.length)document.getElementById('retry-wrong').onclick=()=>startQuiz(day,wrong,true);
    document.getElementById('redo').onclick=()=>startQuiz(day,day.words.map((_,i)=>i));
  }
  function render() {
    if(!Array.isArray(days)||days.length!==weekNames.length*7){root.textContent='词库未能加载，请刷新页面重试。';return;}
    const parts=location.hash.replace(/^#/, '').split('/');
    if(parts[0]==='week'&&Number(parts[1])>=1&&Number(parts[1])<=weekNames.length)weekPage(Number(parts[1]));
    else if(parts[0]==='day'&&days.some(day=>day.day===Number(parts[1]))){renderDay(days[Number(parts[1])-1],['learn','typing','write','quiz'].includes(parts[2])?parts[2]:'learn');}
    else home();
    window.scrollTo(0,0);
  }
  document.getElementById('export').onclick=()=>{
    const blob=new Blob([JSON.stringify(progress,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download='雅思单词学习记录.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  document.getElementById('import').onchange=async event=>{
    try{
      const file=event.target.files[0];if(!file)return;
      if(file.size>5000000)throw new Error('文件过大');
      const data=JSON.parse(await file.text());
      if(data.version!==1||!data.days||typeof data.days!=='object'||Array.isArray(data.days))throw new Error('格式错误');
      upgradeLessons(data);
      for(const [id,state] of Object.entries(data.days)){
        const day=days.find(d=>String(d.day)===id);
        if(!day||!Array.isArray(state.studied)||!Array.isArray(state.tests)||!state.drafts||state.tests.length>30)throw new Error('记录无效');
        state.studied=[...new Set(state.studied)].filter(word=>day.words.some(w=>w.word===word));
        for(const test of [...state.tests,...(state.quiz?[state.quiz]:[])]){
          if(!Array.isArray(test.order)||!Array.isArray(test.answers)||test.order.length>30||test.answers.length>test.order.length||!test.order.every(i=>Number.isInteger(i)&&i>=0&&i<30)||!test.answers.every(a=>Number.isInteger(a.index)&&a.index>=0&&a.index<30&&typeof a.correct==='boolean'&&typeof a.given==='string'))throw new Error('测验记录无效');
        }
      }
      if(!confirm('导入后将替换当前浏览器的学习记录，是否继续？'))return;
      progress=data;save();render();toast('学习记录已导入。');
    }catch{toast('无法导入，请选择本站导出的学习记录文件。');}
    event.target.value='';
  };
  window.addEventListener('hashchange',()=>{exerciseIndex=0;render();});
  render();
})();
