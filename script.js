// ============================================================
//  Interface: estado, desenho do braço, áudio e eventos.
//  A teoria musical está em theory.js.
// ============================================================

// Cores usadas só quando há 2+ escalas sendo comparadas.
const LAYER_COLORS = ['#1f6f8b', '#c2691b', '#6d4c9f', '#4c7a2b', '#a83a6b', '#6b6257'];
const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
const DOUBLE_INLAY_FRETS = [12, 24];
const STORAGE_KEY = 'escalas-guitarra';

const state = {
  layers: [{ key: 'C', scale: 'major', color: LAYER_COLORS[0] }],
  active: 0,            // escala que os botões de tom/tipo editam
  tuning: 'standard',
  frets: 15,
  labels: 'notes',      // 'notes' | 'degrees'
  leftHanded: false,
  separateBoards: false,
  view: 'all',          // 'all' | 'region' | número da posição (0..n-1)
  region: { start: 5, span: 4 },
  hideOutside: false,
  chordSize: 3,
  chord: null,          // índice do acorde destacado
  bpm: 110,
};

const $ = (id) => document.getElementById(id);
const activeLayer = () => state.layers[state.active];
const comparing = () => state.layers.length > 1;
const openStrings = () => TUNINGS[state.tuning].notes.map(midiNumber);
// Acorde destacado no braço (nenhum ao comparar escalas).
const activeChord = () =>
  state.chord === null || comparing() ? null : chordsFor(activeLayer(), state.chordSize)[state.chord] ?? null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text, onClick) {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

// ------------------------------------------------------------
//  Salvar e restaurar (no navegador e no endereço da página)
// ------------------------------------------------------------
function serialize() {
  const params = new URLSearchParams();
  params.set('s', state.layers.map((l) => `${l.key}.${l.scale}`).join(','));
  params.set('t', state.tuning);
  params.set('c', state.frets);
  params.set('p', state.view);
  return params.toString();
}

function save() {
  const { chord, ...saved } = state;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* modo privado */ }
  history.replaceState(null, '', `#${serialize()}`);
}

// Aceita só valores conhecidos: o endereço pode ter sido editado à mão.
function apply(data) {
  if (!data || typeof data !== 'object') return;
  if (Array.isArray(data.layers)) {
    const layers = data.layers
      .filter((l) => l && SHARP_NOTES.includes(l.key) && Object.hasOwn(SCALES, l.scale))
      .slice(0, LAYER_COLORS.length)
      .map((l, i) => ({ key: l.key, scale: l.scale, color: LAYER_COLORS[i] }));
    if (layers.length) state.layers = layers;
  }
  if (Object.hasOwn(TUNINGS, data.tuning)) state.tuning = data.tuning;
  if ([12, 15, 18, 22, 24].includes(data.frets)) state.frets = data.frets;
  if (['notes', 'degrees'].includes(data.labels)) state.labels = data.labels;
  if (data.view === 'all' || data.view === 'region' || (Number.isInteger(data.view) && data.view >= 0)) {
    state.view = data.view;
  }
  if ([3, 4].includes(data.chordSize)) state.chordSize = data.chordSize;
  if ([60, 110, 180].includes(data.bpm)) state.bpm = data.bpm;
  ['leftHanded', 'separateBoards', 'hideOutside'].forEach((k) => {
    if (typeof data[k] === 'boolean') state[k] = data[k];
  });
  const { start, span } = data.region ?? {};
  if (Number.isInteger(start) && start >= 0) state.region.start = start;
  if (Number.isInteger(span) && span >= 2 && span <= 7) state.region.span = span;
  if (Number.isInteger(data.active)) state.active = data.active;
  state.active = Math.min(Math.max(state.active, 0), state.layers.length - 1);
}

function restore() {
  try { apply(JSON.parse(localStorage.getItem(STORAGE_KEY))); } catch { /* sem dados salvos */ }
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('s')) return;
  const view = params.get('p');
  apply({
    layers: params.get('s').split(',').map((part) => {
      const [key, scale] = part.split('.');
      return { key, scale };
    }),
    tuning: params.get('t'),
    frets: Number(params.get('c')),
    view: /^\d$/.test(view) ? Number(view) : view,
  });
}

// ------------------------------------------------------------
//  Áudio
// ------------------------------------------------------------
let audioCtx = null;
function playNote(midi, duration = 0.8, volume = 0.3) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state !== 'running') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(now + duration);
  } catch {
    /* áudio indisponível */
  }
}

let playTimer = null;

function stopPlaying() {
  clearTimeout(playTimer);
  playTimer = null;
  document.querySelectorAll('.playing').forEach((n) => n.classList.remove('playing'));
  $('play').textContent = '▶ Ouvir';
}

// Sobe e desce a posição ou o trecho escolhido; no braço todo, uma oitava a partir da tônica.
function sequenceToPlay() {
  const layer = activeLayer();
  const open = openStrings();
  let up;
  if (typeof state.view === 'number') {
    up = currentPositions()[state.view].cells.map(({ s, f }) => ({ midi: open[s] + f, s, f }));
  } else if (state.view === 'region') {
    const { start, span } = state.region;
    const inScale = new Set(spellScale(layer).map((n) => n.index));
    up = open.flatMap((openMidi, s) => Array.from({ length: span }, (_, i) => ({ midi: openMidi + start + i, s, f: start + i })))
      .filter((n) => inScale.has(mod12(n.midi)));
  } else {
    const root = open[0] + mod12(noteIndex(layer.key) - open[0]);
    up = [...SCALES[layer.scale].intervals, 12].map((i) => ({ midi: root + i }));
  }
  up = up.sort((a, b) => a.midi - b.midi).filter((n, i, all) => n.midi !== all[i - 1]?.midi);
  return [...up, ...up.slice(0, -1).reverse()];
}

function playScale() {
  if (playTimer) return stopPlaying();
  const sequence = sequenceToPlay();
  const interval = 60000 / state.bpm;
  $('play').textContent = '■ Parar';

  const step = (i) => {
    document.querySelectorAll('.playing').forEach((n) => n.classList.remove('playing'));
    if (i === sequence.length) return stopPlaying();
    const { midi, s, f } = sequence[i];
    playNote(midi, Math.min(0.8, (interval / 1000) * 1.6));
    const where = s === undefined ? `[data-midi="${midi}"]` : `[data-pos="${s}:${f}"]`;
    document.querySelectorAll(`.note${where}`).forEach((n) => n.classList.add('playing'));
    playTimer = setTimeout(step, interval, i + 1);
  };
  step(0);
}

function playChord(chord) {
  const open = openStrings();
  const root = open[0] + mod12(chord.root - open[0]) + 12;
  chord.tones.forEach((tone, i) => {
    setTimeout(playNote, i * 70, root + mod12(tone.index - chord.root), 1.4, 0.18);
  });
}

// ------------------------------------------------------------
//  Braço
// ------------------------------------------------------------
function currentPositions() {
  return positionsFor(activeLayer(), TUNINGS[state.tuning].notes, 24);
}

// O que fica em foco: posição, trecho livre ou o braço todo.
function focusArea() {
  if (state.view === 'region') {
    const { start, span } = state.region;
    return { from: start, to: start + span - 1, has: (s, f) => f >= start && f < start + span };
  }
  if (typeof state.view === 'number') {
    const position = currentPositions()[state.view];
    const cells = new Set(position.cells.map((c) => `${c.s}:${c.f}`));
    return { from: position.from, to: position.to, has: (s, f) => cells.has(`${s}:${f}`) };
  }
  return null;
}

// Para cada nota (0-11), quais das escalas mostradas a contêm.
function hitTable(layers) {
  const table = Array.from({ length: 12 }, () => []);
  layers.forEach((layer) => {
    spellScale(layer).forEach((note, i) => {
      table[note.index].push({ ...note, isTonic: i === 0, layer });
    });
  });
  return table;
}

function buildNote(hits, chord) {
  const note = el('button', 'note');
  note.type = 'button';
  const [first] = hits;
  const chordTone = chord?.tones.find((t) => t.index === first.index);

  if (comparing()) {
    const colors = hits.map((h) => h.layer.color);
    const step = 360 / colors.length;
    note.style.background = colors.length === 1
      ? colors[0]
      : `conic-gradient(from -90deg, ${colors.map((c, i) => `${c} ${i * step}deg ${(i + 1) * step}deg`).join(', ')})`;
  }
  // Com um acorde escolhido, o destaque passa a ser a fundamental dele.
  const isRoot = chord ? chord.root === first.index : hits.some((h) => h.isTonic);
  if (isRoot) note.classList.add('tonic');

  const sameDegree = hits.every((h) => h.degree === first.degree);
  note.textContent = state.labels === 'degrees' && sameDegree ? first.degree : (chordTone ?? first).name;
  note.title = hits.map((h) => `${scaleTitle(h.layer)}: ${h.name}, grau ${h.degree}`).join('\n');
  return note;
}

function buildBoard(layers) {
  const tuning = TUNINGS[state.tuning].notes;
  const open = openStrings();
  const table = hitTable(layers);
  const focus = focusArea();
  const chord = activeChord();
  const frets = Math.max(state.frets, focus?.to ?? 0);
  const inlayRow = tuning.length - 1 - Math.floor(tuning.length / 2);

  const board = el('div', 'board');
  board.style.setProperty('--frets', frets);
  if (tuning.length % 2) board.classList.add('odd-strings');

  // Da corda aguda (em cima) para a grave (embaixo).
  for (let s = tuning.length - 1; s >= 0; s--) {
    const row = el('div', 'string');
    row.style.setProperty('--gauge', `${1 + ((tuning.length - 1 - s) * 2) / (tuning.length - 1)}px`);
    row.appendChild(el('span', 'string-name', tuning[s].replace(/\d/, '')));

    for (let f = 0; f <= frets; f++) {
      const cell = el('div', f === 0 ? 'fret open' : 'fret');
      if (s === inlayRow && INLAY_FRETS.includes(f)) {
        cell.classList.add(DOUBLE_INLAY_FRETS.includes(f) ? 'inlay-double' : 'inlay');
      }
      if (state.view === 'region' && f >= focus.from && f <= focus.to) cell.classList.add('in-region');

      const midi = open[s] + f;
      const hits = table[mod12(midi)];
      const muted = (focus && !focus.has(s, f)) || (chord && !chord.tones.some((t) => t.index === mod12(midi)));
      if (hits.length && !(muted && state.hideOutside)) {
        const note = buildNote(hits, chord);
        note.classList.toggle('muted', Boolean(muted));
        note.dataset.midi = muted ? '' : midi;
        note.dataset.pos = `${s}:${f}`;
        note.addEventListener('click', () => playNote(midi));
        cell.appendChild(note);
      }
      row.appendChild(cell);
    }
    board.appendChild(row);
  }

  const numbers = el('div', 'fret-numbers');
  numbers.appendChild(el('span', 'string-name'));
  for (let f = 0; f <= frets; f++) {
    numbers.appendChild(el('span', INLAY_FRETS.includes(f) ? 'marked' : '', f));
  }
  board.appendChild(numbers);
  return board;
}

function renderBoards() {
  const container = $('boards');
  const offsets = [...container.querySelectorAll('.scroller')].map((n) => n.scrollLeft);
  container.replaceChildren();

  const groups = comparing() && state.separateBoards ? state.layers.map((l) => [l]) : [state.layers];
  groups.forEach((layers) => {
    if (groups.length > 1) {
      const title = el('h3', 'board-title', scaleTitle(layers[0]));
      title.style.setProperty('--color', layers[0].color);
      container.appendChild(title);
    }
    const scroller = el('div', 'scroller');
    scroller.dir = state.leftHanded ? 'rtl' : 'ltr';
    scroller.appendChild(buildBoard(layers));
    container.appendChild(scroller);
  });

  container.querySelectorAll('.scroller').forEach((n, i) => { n.scrollLeft = offsets[i] ?? 0; });
}

// Em telas estreitas, leva o braço até o trecho em foco.
function scrollToFocus() {
  const focus = focusArea();
  if (!focus) return;
  document.querySelectorAll('.scroller').forEach((scroller) => {
    const cell = scroller.querySelector('.string').children[focus.from + 1];
    const name = scroller.querySelector('.string-name');
    const box = cell.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    scroller.scrollLeft += state.leftHanded
      ? box.right - (view.right - name.offsetWidth)
      : box.left - (view.left + name.offsetWidth);
  });
}

// ------------------------------------------------------------
//  Controles
// ------------------------------------------------------------
function renderTabs() {
  const tabs = $('tabs');
  tabs.replaceChildren();

  if (comparing()) {
    state.layers.forEach((layer, i) => {
      const tab = el('span', 'tab');
      tab.style.setProperty('--color', layer.color);
      tab.classList.toggle('active', i === state.active);
      const select = button('tab-select', scaleTitle(layer), () => change(() => { state.active = i; }));
      select.setAttribute('aria-pressed', i === state.active);
      const remove = button('tab-remove', '×', () => change(() => {
        state.layers.splice(i, 1);
        if (state.active >= i && state.active > 0) state.active--;
      }));
      remove.setAttribute('aria-label', `Remover ${scaleTitle(layer)}`);
      tab.append(select, remove);
      tabs.appendChild(tab);
    });
  }

  if (state.layers.length < LAYER_COLORS.length) {
    tabs.appendChild(button('add-scale', '+ Comparar com outra escala', () => change(() => {
      const color = LAYER_COLORS.find((c) => state.layers.every((l) => l.color !== c));
      const { key } = activeLayer();
      state.layers.push({ key, scale: 'pentatonic_minor', color });
      state.active = state.layers.length - 1;
    })));
  }
}

function renderNotes() {
  const list = $('notes');
  list.replaceChildren();
  const open = openStrings();
  const root = open[0] + mod12(noteIndex(activeLayer().key) - open[0]) + 12;

  spellScale(activeLayer()).forEach((note, i) => {
    const item = button(i === 0 ? 'degree tonic' : 'degree', undefined, () => playNote(root + note.interval));
    item.append(el('strong', '', note.name), el('small', '', note.degree));
    list.appendChild(item);
  });
}

function renderViews() {
  const views = $('views');
  const focused = document.activeElement?.closest('#views') ? document.activeElement.dataset.value : null;
  views.replaceChildren();

  const option = (value, text, title) => {
    const node = button('', text, () => {
      change(() => { state.view = value; });
      scrollToFocus();
    });
    node.dataset.value = value;
    node.title = title;
    node.setAttribute('aria-pressed', state.view === value);
    views.appendChild(node);
    if (String(value) === focused) node.focus({ preventScroll: true });
  };

  option('all', 'Tudo', 'O braço todo');
  if (!comparing()) {
    currentPositions().forEach((p, i) => option(i, i + 1, `Casas ${p.from} a ${p.to}, começa em ${p.start}`));
  }
  option('region', 'Trecho', 'Escolha um trecho do braço');
}

function renderChords() {
  const chords = comparing() ? [] : chordsFor(activeLayer(), state.chordSize);
  $('chordsSection').hidden = chords.length === 0;
  const list = $('chords');
  list.replaceChildren();

  chords.forEach((chord, i) => {
    const node = button('chord', undefined, () => {
      const selected = state.chord !== i;
      change(() => { state.chord = selected ? i : null; }, { keepChord: true });
      $('chords').children[i].focus({ preventScroll: true });
      if (selected) playChord(chord);
    });
    node.setAttribute('aria-pressed', state.chord === i);
    node.append(
      el('small', '', chord.numeral),
      el('strong', '', chord.name),
      el('span', '', chord.tones.map((t) => t.name).join(' ')),
    );
    list.appendChild(node);
  });
}

function renderTexts() {
  let hint = '';
  if (typeof state.view === 'number') {
    const { from, to, start } = currentPositions()[state.view];
    hint = `Casas ${from} a ${to}, começando em ${start} na corda mais grave.`;
  }
  $('hint').textContent = hint;

  const chord = activeChord();
  $('legend').textContent = chord
    ? `Mostrando ${chord.name}. Em destaque, a fundamental do acorde.`
    : comparing()
      ? 'Cada escala tem uma cor; notas em comum são divididas. O contorno marca as tônicas.'
      : 'Em vermelho, as tônicas. Toque numa nota para ouvir.';
}

function renderControls() {
  const layer = activeLayer();
  document.body.classList.toggle('comparing', comparing());

  const press = (id, value) => $(id).querySelectorAll('button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.value === String(value)));
  press('keys', layer.key);
  press('labels', state.labels);
  press('chordSize', state.chordSize);

  $('scale').value = layer.scale;
  $('tuning').value = state.tuning;
  $('frets').value = state.frets;
  $('bpm').value = state.bpm;
  $('leftHanded').checked = state.leftHanded;
  $('separateBoards').checked = state.separateBoards;
  $('hideOutside').checked = state.hideOutside;

  const { span } = state.region;
  const maxStart = state.frets - span + 1;
  state.region.start = Math.min(state.region.start, maxStart);
  $('regionStart').max = maxStart;
  $('regionStart').value = state.region.start;
  $('regionSpan').value = span;
  $('regionLabel').textContent = state.region.start;

  $('region').hidden = state.view !== 'region';
  $('hideWrap').hidden = state.view === 'all' && activeChord() === null;
  $('separateWrap').hidden = !comparing();
}

function render() {
  // A posição pode deixar de existir ao trocar de escala ou ao comparar.
  if (typeof state.view === 'number' && (comparing() || state.view >= currentPositions().length)) {
    state.view = 'all';
  }
  renderControls();
  renderTabs();
  renderNotes();
  renderViews();
  renderChords();
  renderTexts();
  renderBoards();
}

// Toda mudança passa por aqui: aplica, redesenha e salva.
function change(mutate, { keepChord = false } = {}) {
  stopPlaying();
  if (!keepChord) state.chord = null;
  mutate();
  render();
  save();
}

// ------------------------------------------------------------
//  Início
// ------------------------------------------------------------
function setup() {
  SHARP_NOTES.forEach((note, i) => {
    const key = button('', undefined, () => change(() => { activeLayer().key = note; }));
    key.dataset.value = note;
    key.appendChild(el('span', '', note));
    if (FLAT_NOTES[i] !== note) key.appendChild(el('span', 'alt', FLAT_NOTES[i]));
    $('keys').appendChild(key);
  });

  Object.entries(SCALE_GROUPS).forEach(([label, ids]) => {
    const group = el('optgroup');
    group.label = label;
    ids.forEach((id) => group.appendChild(new Option(SCALES[id].name, id)));
    $('scale').appendChild(group);
  });
  Object.entries(TUNINGS).forEach(([id, t]) => $('tuning').appendChild(new Option(t.name, id)));

  const onChange = (id, mutate, options) =>
    $(id).addEventListener('change', (e) => change(() => mutate(e.target), options));
  onChange('scale', (t) => { activeLayer().scale = t.value; });
  onChange('tuning', (t) => { state.tuning = t.value; });
  onChange('frets', (t) => { state.frets = Number(t.value); });
  onChange('bpm', (t) => { state.bpm = Number(t.value); }, { keepChord: true });
  onChange('leftHanded', (t) => { state.leftHanded = t.checked; }, { keepChord: true });
  onChange('separateBoards', (t) => { state.separateBoards = t.checked; });
  onChange('hideOutside', (t) => { state.hideOutside = t.checked; }, { keepChord: true });
  onChange('regionSpan', (t) => { state.region.span = Number(t.value); }, { keepChord: true });
  $('regionStart').addEventListener('input', (e) => {
    change(() => { state.region.start = Number(e.target.value); }, { keepChord: true });
    scrollToFocus();
  });

  const onPick = (id, mutate) => $(id).addEventListener('click', (e) => {
    const value = e.target.closest('button')?.dataset.value;
    if (value) change(() => mutate(value), { keepChord: true });
  });
  onPick('labels', (value) => { state.labels = value; });
  onPick('chordSize', (value) => { state.chordSize = Number(value); });
  $('play').addEventListener('click', playScale);

  // Fecha os ajustes ao clicar fora ou apertar Esc.
  document.addEventListener('click', (e) => {
    if (!$('settings').contains(e.target)) $('settings').open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('settings').open = false;
  });

  window.addEventListener('hashchange', () => {
    if (location.hash.slice(1) === serialize()) return;
    stopPlaying();
    state.chord = null;
    restore();
    render();
  });
}

setup();
restore();
render();
save();
scrollToFocus();
