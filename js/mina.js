/* MINA: Manahil's Intelligent Network Assistant. Mascot + chat + voice. Talks to /api/chat (secure backend). */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WELCOME = "Hey there! 👋 I'm MINA, Manahil's personal AI assistant. I can tell you all about her skills, projects, experience, and achievements. What would you like to know?";
  var CHIPS = ['Who is Manahil?', 'What technologies does she use?', 'Show me her mobile projects', 'Tell me about DineEase', 'Is she available for opportunities?', 'How can I contact her?'];
  var hist = [], busy = false, opened = false;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, attrs, kids) { var e = document.createElement(tag); for (var k in (attrs || {})) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }

  /* ---------- mascot (inline SVG, CSS animated) ---------- */
  var SVG = '<svg viewBox="0 0 100 120" aria-hidden="true"><defs><linearGradient id="mk-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6f36b"/><stop offset="1" stop-color="#3fa77a"/></linearGradient><radialGradient id="mk-s" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe6d2"/><stop offset="1" stop-color="#f3bf9f"/></radialGradient><linearGradient id="mk-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6a4f"/><stop offset="1" stop-color="#0b2a20"/></linearGradient></defs>' +
    '<ellipse cx="50" cy="114" rx="26" ry="4.5" fill="#000" opacity=".25"/>' +
    '<path d="M24 112c0-22 10-34 26-34s26 12 26 34z" fill="url(#mk-b)" stroke="#0f3d2e" stroke-width="2"/><path d="M42 80l8 12 8-12" fill="#fff" stroke="#0f3d2e" stroke-width="1.5"/>' +
    '<g class="m-arm"><path d="M72 78c10 2 16 10 15 20" stroke="#0f3d2e" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M72 78c10 2 16 10 15 20" stroke="#3fa77a" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="87" cy="99" r="6" fill="url(#mk-s)" stroke="#0f3d2e" stroke-width="1.5"/></g>' +
    '<path d="M28 78c-9 2-14 10-13 20" stroke="#0f3d2e" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M28 78c-9 2-14 10-13 20" stroke="#3fa77a" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="15" cy="99" r="6" fill="url(#mk-s)" stroke="#0f3d2e" stroke-width="1.5"/>' +
    '<circle cx="50" cy="20" r="9" fill="url(#mk-h)" stroke="#0f3d2e" stroke-width="2"/>' +
    '<circle cx="50" cy="50" r="30" fill="url(#mk-h)" stroke="#0f3d2e" stroke-width="2"/>' +
    '<ellipse cx="50" cy="54" rx="25" ry="23" fill="url(#mk-s)" stroke="#0f3d2e" stroke-width="2"/>' +
    '<path d="M24 46c4-18 18-22 28-22s24 6 24 22c-8-10-20-12-26-12s-20 2-26 12z" fill="url(#mk-h)"/>' +
    '<path d="M22 50v16" stroke="#d6f36b" stroke-width="5" stroke-linecap="round"/><path d="M78 50v16" stroke="#d6f36b" stroke-width="5" stroke-linecap="round"/><path d="M23 44c0-20 12-30 27-30s27 10 27 30" fill="none" stroke="#d6f36b" stroke-width="3" opacity=".9"/>' +
    '<line x1="50" y1="11" x2="50" y2="3" stroke="#0f3d2e" stroke-width="2"/><circle class="m-glow" cx="50" cy="3" r="4.5" fill="#d6f36b" stroke="#0f3d2e" stroke-width="1.5"/>' +
    '<g class="m-eyes"><ellipse cx="39" cy="53" rx="6" ry="7" fill="#fff" stroke="#0f3d2e" stroke-width="1.2"/><ellipse cx="61" cy="53" rx="6" ry="7" fill="#fff" stroke="#0f3d2e" stroke-width="1.2"/><circle cx="40" cy="54" r="3.8" fill="#0f3d2e"/><circle cx="62" cy="54" r="3.8" fill="#0f3d2e"/><circle cx="41.3" cy="52.4" r="1.4" fill="#fff"/><circle cx="63.3" cy="52.4" r="1.4" fill="#fff"/></g>' +
    '<circle cx="31" cy="63" r="4.5" fill="#ff9aa2" opacity=".55"/><circle cx="69" cy="63" r="4.5" fill="#ff9aa2" opacity=".55"/>' +
    '<path class="m-mouth" d="M43 64q7 8 14 0" fill="#7a2230" stroke="#7a2230" stroke-width="2" stroke-linecap="round"/></svg>';

  var fab = h('button', { class: 'mina-fab', type: 'button', 'aria-label': 'Meet MINA, your AI assistant. Open chat', 'aria-haspopup': 'dialog' }, [h('span', { class: 'mina-tip', text: 'Meet MINA – Your AI Assistant' })]);
  fab.insertAdjacentHTML('afterbegin', SVG);

  /* ---------- panel ---------- */
  var body = h('div', { class: 'm-body', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversation with MINA' }), input = h('input', { type: 'text', placeholder: 'Ask about Manahil…', 'aria-label': 'Type your question', maxlength: 400, autocomplete: 'off' });
  var btnMute = h('button', { class: 'm-ic', type: 'button', 'aria-label': 'Mute voice', 'aria-pressed': 'false', title: 'Mute / unmute voice', text: '🔊' });
  var btnStop = h('button', { class: 'm-ic', type: 'button', 'aria-label': 'Stop speaking', title: 'Stop speaking', text: '⏹', hidden: true });
  var btnMin = h('button', { class: 'm-ic', type: 'button', 'aria-label': 'Minimize chat', title: 'Minimize', text: '–' });
  var btnClose = h('button', { class: 'm-ic', type: 'button', 'aria-label': 'Close chat', title: 'Close', text: '✕' });
  var btnMic = h('button', { class: 'm-ic m-mic', type: 'button', 'aria-label': 'Speak your question', title: 'Speak your question', text: '🎤' });
  var btnSend = h('button', { class: 'm-ic m-send', type: 'submit', 'aria-label': 'Send message', text: '➤' });
  var chips = h('div', { class: 'm-chips', role: 'group', 'aria-label': 'Suggested questions' });
  var av = h('div', { class: 'm-av' }); av.innerHTML = SVG.replace(/mk-/g, 'mq-');
  var status = h('span', { text: 'AI assistant · online' });
  var panel = h('div', { class: 'mina-panel', role: 'dialog', 'aria-label': 'MINA AI assistant chat', 'aria-modal': 'false' }, [
    h('div', { class: 'm-head' }, [av, h('div', { class: 'm-title' }, [h('b', { text: 'MINA AI ✨' }), h('small', null, [h('span', { class: 'm-bars', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]), status])]), btnStop, btnMute, btnMin, btnClose]),
    body, chips, h('form', { class: 'm-form' }, [btnMic, input, btnSend])]);
  document.body.appendChild(fab); document.body.appendChild(panel);
  CHIPS.forEach(function (c) { chips.appendChild(h('button', { type: 'button', text: c, onclick: function () { send(c); } })); });

  /* ---------- voice: text-to-speech ---------- */
  var synth = window.speechSynthesis, voice = null, muted = false;
  try { muted = sessionStorage.getItem('mina_muted') === '1'; } catch (e) { }
  function pickVoice() { if (!synth) return; var v = synth.getVoices(); voice = v.filter(function (x) { return /^en/i.test(x.lang) && /(zira|samantha|female|jenny|aria|susan|hazel|karen|moira|google uk english female|natasha)/i.test(x.name); })[0] || v.filter(function (x) { return /^en/i.test(x.lang); })[0] || null; }
  if (synth) { pickVoice(); if (synth.onvoiceschanged !== undefined) synth.onvoiceschanged = pickVoice; } else { btnMute.hidden = true; }
  function talking(on) { panel.classList.toggle('talk', on); fab.classList.toggle('talk', on); btnStop.hidden = !on; status.textContent = on ? 'Speaking…' : 'AI assistant · online'; }
  function stopSpeech() { if (synth) { synth.cancel(); } talking(false); }
  function speak(text) {
    if (!synth || muted || !text) return; synth.cancel();
    var clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/https?:\/\/\S+/g, 'the link').replace(/[*_#`]/g, '').trim();
    var parts = clean.match(/[^.!?\n]+[.!?]*/g) || [clean], left = parts.length;
    parts.forEach(function (p) { if (!p.trim()) { left--; return; } var u = new SpeechSynthesisUtterance(p.trim()); if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US'; u.pitch = 1.12; u.rate = 1.02; u.onstart = function () { talking(true); }; u.onend = u.onerror = function () { if (--left <= 0) talking(false); }; synth.speak(u); });
  }
  btnMute.addEventListener('click', function () { muted = !muted; try { sessionStorage.setItem('mina_muted', muted ? '1' : '0'); } catch (e) { } btnMute.textContent = muted ? '🔇' : '🔊'; btnMute.setAttribute('aria-pressed', muted); btnMute.setAttribute('aria-label', muted ? 'Unmute voice' : 'Mute voice'); if (muted) stopSpeech(); });
  if (muted) { btnMute.textContent = '🔇'; btnMute.setAttribute('aria-pressed', 'true'); }
  btnStop.addEventListener('click', stopSpeech);

  /* ---------- voice: speech recognition ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
  if (!SR) { btnMic.hidden = true; } else {
    btnMic.addEventListener('click', function () {
      if (rec) { rec.stop(); return; } stopSpeech();
      rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = true; rec.maxAlternatives = 1; btnMic.classList.add('rec'); status.textContent = 'Listening…';
      rec.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; input.value = t; if (e.results[e.results.length - 1].isFinal) { var q = t; input.value = ''; send(q); } };
      rec.onerror = function (e) { note(e.error === 'not-allowed' ? 'Microphone permission was blocked. You can type your question instead.' : 'I could not hear that. Please try again or type your question.'); };
      rec.onend = function () { rec = null; btnMic.classList.remove('rec'); status.textContent = 'AI assistant · online'; };
      try { rec.start(); } catch (e) { rec = null; btnMic.classList.remove('rec'); }
    });
  }

  /* ---------- messages ---------- */
  function addMsg(who, text, noteText, cls) { var m = h('div', { class: 'm-msg ' + who + (cls ? ' ' + cls : ''), text: text }); if (noteText) m.appendChild(h('span', { class: 'm-note', text: noteText })); body.appendChild(m); body.scrollTop = body.scrollHeight; return m; }
  function note(t) { addMsg('bot', t, '', 'err'); }
  function typing(on) { var t = $('.m-typing', body); if (on && !t) { body.appendChild(h('div', { class: 'm-msg bot m-typing', 'aria-label': 'MINA is typing' }, [h('i'), h('i'), h('i')])); body.scrollTop = body.scrollHeight; } else if (!on && t) t.remove(); }

  /* ---------- page actions (reuse portfolio data and showcase) ---------- */
  var CATS = { mobile: 'Mobile', web: 'Web', desktop: 'Desktop', fyp: 'FYP', internship: 'Internship', all: 'All' };
  function act(a) {
    if (!a || !window.PF_API) return; var v = a.value;
    setTimeout(function () {
      if (a.type === 'filter') PF_API.filter(CATS[v.toLowerCase()] || 'All'); else if (a.type === 'open') PF_API.open(v); else if (a.type === 'goto') PF_API.goto(v);
      if (innerWidth < 700) panel.classList.add('min');
    }, 650);
  }

  /* ---------- offline fallback (uses the same data.js; only when the AI backend is unreachable) ---------- */
  function local(q) {
    var D = window.PF_API && PF_API.data ? PF_API.data() : window.PF_DATA, t = q.toLowerCase(), ci = D.contactInfo || {};
    var proj = D.projects.filter(function (p) { return t.indexOf(p.title.toLowerCase().replace(/ \(.*\)/, '')) >= 0; })[0];
    if (proj) return { reply: proj.title + ': ' + proj.tagline + '. ' + proj.description.split('. ').slice(0, 2).join('. ') + '. Tech: ' + proj.stack.join(', ') + '.', action: { type: 'open', value: proj.title } };
    var cat = /mobile|react native|android/.test(t) ? 'Mobile' : /desktop|winforms|java/.test(t) && /project|show|work/.test(t) ? 'Desktop' : /web/.test(t) && /project|show|work/.test(t) ? 'Web' : /project|best|show|work|portfolio/.test(t) ? 'All' : '';
    if (cat) return { reply: 'Of course! Let me show you her ' + (cat === 'All' ? '' : cat.toLowerCase() + ' ') + 'projects.', action: { type: 'filter', value: cat } };
    if (/contact|email|reach|phone|hire|linkedin|github/.test(t)) return { reply: 'You can email Manahil at ' + ci.email + ' or call ' + ci.phone + '. She is also on LinkedIn and GitHub, linked in the Contact section.', action: { type: 'goto', value: 'contact' } };
    if (/available|opportunit|open to|job|intern/.test(t)) return { reply: ci.availability + '.' };
    if (/cgpa|gpa|education|degree|university|study/.test(t)) return { reply: D.education[0][1] + ' at ' + D.education[0][2] + '.' };
    if (/achiev|award|finalist|competition|international|venture|icsdi/.test(t)) return { reply: D.recognition.join('. ') + '.' };
    if (/skill|tech|stack|language|tools|know/.test(t)) return { reply: D.skills.map(function (s) { return s[0] + ': ' + s[1].split(',').slice(0, 4).join(', '); }).join('. ') + '.' };
    if (/scale ?up|wisdom|mentor|intern/.test(t)) return { reply: D.program.summary };
    if (/cyber|security/.test(t)) return { reply: D.skills.filter(function (s) { return /Security/.test(s[0]); })[0][1] + '. She has also worked as a cybersecurity intern at DevelopersHub Corporation and Cryptonic Area.' };
    if (/who|about|introduce/.test(t)) return { reply: D.profile.bio.split('\n\n')[0] };
    return { reply: "I don't have that detail in Manahil's portfolio. You can ask about her skills, projects, experience, achievements, or contact her at " + ci.email + '.' };
  }

  /* ---------- send ---------- */
  function send(text) {
    text = (text || '').trim().slice(0, 400); if (!text || busy) return; stopSpeech(); input.value = ''; busy = true; chips.style.display = 'none';
    addMsg('me', text); hist.push({ role: 'user', content: text }); typing(true);
    var ctl = ('AbortController' in window) ? new AbortController() : null, to = setTimeout(function () { ctl && ctl.abort(); }, 25000);
    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: hist.slice(-10) }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.reply) throw new Error(j.error || 'bad'); return j; }); })
      .catch(function (e) { var l = local(text); l.offline = true; return l; })
      .then(function (j) { clearTimeout(to); typing(false); addMsg('bot', j.reply, j.offline ? 'Quick answer from her portfolio (live AI is currently unavailable).' : ''); hist.push({ role: 'assistant', content: j.reply }); speak(j.reply); act(j.action); busy = false; try { sessionStorage.setItem('mina_hist', JSON.stringify(hist.slice(-20))); } catch (e) { } });
  }
  panel.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });

  /* ---------- open / close ---------- */
  function openChat() {
    panel.classList.add('show'); panel.classList.remove('min'); fab.classList.add('open'); fab.style.visibility = 'hidden';
    if (!opened) { opened = true; var saved = null; try { saved = JSON.parse(sessionStorage.getItem('mina_hist') || 'null'); } catch (e) { }
      addMsg('bot', WELCOME); speak(WELCOME);
      if (saved && saved.length) { hist = saved; chips.style.display = 'none'; saved.forEach(function (m) { addMsg(m.role === 'user' ? 'me' : 'bot', m.content); }); }
    }
    setTimeout(function () { input.focus(); }, 250);
  }
  function closeChat() { panel.classList.remove('show'); fab.classList.remove('open'); fab.style.visibility = ''; stopSpeech(); if (rec) rec.stop(); fab.focus(); }
  fab.addEventListener('click', openChat); btnClose.addEventListener('click', closeChat);
  btnMin.addEventListener('click', function () { panel.classList.toggle('min'); btnMin.setAttribute('aria-label', panel.classList.contains('min') ? 'Expand chat' : 'Minimize chat'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('show')) closeChat(); });

  /* ---------- peek & wave (about every 2s, never while chat is open or hovered) ---------- */
  if (!RM) {
    (function loop() { setTimeout(function () { if (panel.classList.contains('show') || fab.matches(':hover') || document.hidden) return loop(); fab.classList.add('peek'); setTimeout(function () { fab.classList.remove('peek'); loop(); }, 1900); }, 2000); })();
    fab.style.opacity = 0; fab.style.transform = 'translateY(60px) scale(.6)'; setTimeout(function () { fab.style.transition = 'transform .8s cubic-bezier(.3,1.5,.4,1),opacity .6s'; fab.style.opacity = 1; fab.style.transform = ''; setTimeout(function () { fab.style.transition = ''; fab.style.opacity = ''; }, 900); }, 1200);
  }
})();
