// ============================================================
//  Teoria musical: escalas, afinações, grafia, posições e acordes.
//  Só funções puras — nada aqui mexe na página.
// ============================================================

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NOTES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Letras naturais e suas posições cromáticas, para grafar as notas.
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];

// Nas tônicas com dois nomes, qual preferir em caso de empate.
const PREFERRED_TONIC = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'F#', 'G#': 'Ab', 'A#': 'Bb' };

// Intervalos em semitons a partir da tônica e os graus correspondentes.
// `passing` marca a nota de passagem (blue note) das escalas de blues.
const SCALES = {
  major:             { name: 'Maior (Jônio)',           intervals: [0, 2, 4, 5, 7, 9, 11],    degrees: ['1', '2', '3', '4', '5', '6', '7'] },
  natural_minor:     { name: 'Menor Natural (Eólio)',   intervals: [0, 2, 3, 5, 7, 8, 10],    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  harmonic_minor:    { name: 'Menor Harmônica',         intervals: [0, 2, 3, 5, 7, 8, 11],    degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'] },
  melodic_minor:     { name: 'Menor Melódica',          intervals: [0, 2, 3, 5, 7, 9, 11],    degrees: ['1', '2', 'b3', '4', '5', '6', '7'] },
  altered:           { name: 'Alterada (Super Lócrio)', intervals: [0, 1, 3, 4, 6, 8, 10],    degrees: ['1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'] },

  ionian:            { name: 'Jônio',                   intervals: [0, 2, 4, 5, 7, 9, 11],    degrees: ['1', '2', '3', '4', '5', '6', '7'] },
  dorian:            { name: 'Dórico',                  intervals: [0, 2, 3, 5, 7, 9, 10],    degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'] },
  phrygian:          { name: 'Frígio',                  intervals: [0, 1, 3, 5, 7, 8, 10],    degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'] },
  lydian:            { name: 'Lídio',                   intervals: [0, 2, 4, 6, 7, 9, 11],    degrees: ['1', '2', '3', '#4', '5', '6', '7'] },
  mixolydian:        { name: 'Mixolídio',               intervals: [0, 2, 4, 5, 7, 9, 10],    degrees: ['1', '2', '3', '4', '5', '6', 'b7'] },
  aeolian:           { name: 'Eólio',                   intervals: [0, 2, 3, 5, 7, 8, 10],    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  locrian:           { name: 'Lócrio',                  intervals: [0, 1, 3, 5, 6, 8, 10],    degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'] },

  pentatonic_major:  { name: 'Pentatônica Maior',       intervals: [0, 2, 4, 7, 9],           degrees: ['1', '2', '3', '5', '6'] },
  pentatonic_minor:  { name: 'Pentatônica Menor',       intervals: [0, 3, 5, 7, 10],          degrees: ['1', 'b3', '4', '5', 'b7'] },
  blues_minor:       { name: 'Blues Menor',             intervals: [0, 3, 5, 6, 7, 10],       degrees: ['1', 'b3', '4', 'b5', '5', 'b7'], passing: 6 },
  blues_major:       { name: 'Blues Maior',             intervals: [0, 2, 3, 4, 7, 9],        degrees: ['1', '2', 'b3', '3', '5', '6'],   passing: 3 },

  whole_tone:        { name: 'Tons Inteiros',           intervals: [0, 2, 4, 6, 8, 10],       degrees: ['1', '2', '3', '#4', '#5', 'b7'] },
  dim_whole_half:    { name: 'Diminuta (T-S)',          intervals: [0, 2, 3, 5, 6, 8, 9, 11], degrees: ['1', '2', 'b3', '4', 'b5', 'b6', '6', '7'] },
  dim_half_whole:    { name: 'Diminuta (S-T)',          intervals: [0, 1, 3, 4, 6, 7, 9, 10], degrees: ['1', 'b2', 'b3', '3', '#4', '5', '6', 'b7'] },
  phrygian_dominant: { name: 'Frígio Dominante',        intervals: [0, 1, 4, 5, 7, 8, 10],    degrees: ['1', 'b2', '3', '4', '5', 'b6', 'b7'] },
  hungarian_minor:   { name: 'Menor Húngara',           intervals: [0, 2, 3, 6, 7, 8, 11],    degrees: ['1', '2', 'b3', '#4', '5', 'b6', '7'] },
  harmonic_major:    { name: 'Maior Harmônica',         intervals: [0, 2, 4, 5, 7, 8, 11],    degrees: ['1', '2', '3', '4', '5', 'b6', '7'] },
};

const SCALE_GROUPS = {
  'Mais usadas': ['major', 'natural_minor', 'pentatonic_major', 'pentatonic_minor', 'blues_minor', 'blues_major'],
  'Menores': ['harmonic_minor', 'melodic_minor'],
  'Modos gregos': ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'],
  'Outras': ['altered', 'phrygian_dominant', 'harmonic_major', 'hungarian_minor', 'whole_tone', 'dim_whole_half', 'dim_half_whole'],
};

// Cordas com a oitava, da grave para a aguda.
const TUNINGS = {
  standard:     { name: 'Padrão (E A D G B E)',        notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  drop_d:       { name: 'Drop D (D A D G B E)',        notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  half_down:    { name: 'Meio tom abaixo (Eb)',        notes: ['D#2', 'G#2', 'C#3', 'F#3', 'A#3', 'D#4'] },
  full_down:    { name: 'Um tom abaixo (D G C F A D)', notes: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'] },
  dadgad:       { name: 'DADGAD',                      notes: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
  open_g:       { name: 'Open G (D G D G B D)',        notes: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'] },
  open_d:       { name: 'Open D (D A D F# A D)',       notes: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'] },
  seven_string: { name: '7 cordas (B E A D G B E)',    notes: ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
};

const mod12 = (n) => ((n % 12) + 12) % 12;

function noteIndex(note) {
  const i = SHARP_NOTES.indexOf(note);
  return i !== -1 ? i : FLAT_NOTES.indexOf(note);
}

// Converte 'E2', 'F#3'... em número MIDI (A4 = 69).
function midiNumber(pitch) {
  const [, name, octave] = pitch.match(/^([A-G][#b]?)(\d)$/);
  return (Number(octave) + 1) * 12 + noteIndex(name);
}

// Grafa a escala a partir de uma tônica: cada grau usa a sua própria letra
// (ex.: o b3 de G é sempre um tipo de B, portanto Bb e não A#).
function spellFrom(tonic, scale) {
  const rootLetter = LETTERS.indexOf(tonic[0]);
  const root = noteIndex(tonic);
  return scale.intervals.map((interval, i) => {
    const degree = scale.degrees[i];
    const letter = (rootLetter + parseInt(degree.replace(/\D/g, ''), 10) - 1) % 7;
    const index = (root + interval) % 12;
    const accidental = mod12(index - LETTER_PITCH[letter] + 6) - 6;
    const sign = accidental > 0 ? '#' : 'b';
    return {
      index,
      interval,
      degree,
      name: LETTERS[letter] + sign.repeat(Math.abs(accidental)),
      // Dobrados pesam mais na escolha da tônica.
      cost: Math.abs(accidental) > 1 ? 4 * Math.abs(accidental) : Math.abs(accidental),
    };
  });
}

// Notas de uma escala { key, scale }, escolhendo entre C#/Db a grafia mais simples.
function spellScale({ key, scale }) {
  const index = noteIndex(key);
  const preferred = PREFERRED_TONIC[key];
  const candidates = [...new Set([SHARP_NOTES[index], FLAT_NOTES[index]])]
    .sort((a, b) => (b === preferred) - (a === preferred));
  const total = (notes) => notes.reduce((sum, n) => sum + n.cost, 0);
  return candidates
    .map((tonic) => spellFrom(tonic, SCALES[scale]))
    .reduce((best, notes) => (total(notes) < total(best) ? notes : best));
}

function scaleTitle(layer) {
  return `${spellScale(layer)[0].name} ${SCALES[layer.scale].name}`;
}

// ------------------------------------------------------------
//  Posições
//  Pentatônicas e blues: os 5 desenhos clássicos (2 notas por corda).
//  Demais escalas: 3 notas por corda.
//  A posição k começa no grau k, na corda mais grave.
//  Cada célula é { s, f }: corda (0 = mais grave) e casa.
// ------------------------------------------------------------
function positionsFor(layer, tuning, maxFret) {
  const notes = spellScale(layer);
  const { passing } = SCALES[layer.scale];
  const base = notes.filter((n) => n.interval !== passing);
  const blue = notes.find((n) => n.interval === passing);
  const perString = base.length === 5 ? 2 : 3;
  const open = tuning.map(midiNumber);

  return base.map((start, k) => {
    let midi = open[0] + mod12(start.index - open[0]);
    let i = k;
    let cells = [];
    open.forEach((openMidi, s) => {
      for (let n = 0; n < perString; n++) {
        cells.push({ s, f: midi - openMidi });
        i = (i + 1) % base.length;
        midi += mod12(base[i].index - midi) || 12;
      }
    });

    // Move o desenho uma oitava para caber no braço, o mais perto da pestana.
    const frets = () => cells.map((c) => c.f);
    const shift = (d) => { cells = cells.map((c) => ({ s: c.s, f: c.f + d })); };
    while (Math.min(...frets()) < 0) shift(12);
    while (Math.min(...frets()) >= 12) shift(-12);

    const from = Math.min(...frets());
    const to = Math.max(...frets());

    if (blue) {
      open.forEach((openMidi, s) => {
        for (let f = from; f <= Math.min(to, maxFret); f++) {
          if (mod12(openMidi + f) === blue.index) cells.push({ s, f });
        }
      });
      cells.sort((a, b) => a.s - b.s || a.f - b.f);
    }

    return { cells, from, to, start: start.name };
  });
}

// ------------------------------------------------------------
//  Campo harmônico: acordes em terças (só para escalas de 7 notas)
// ------------------------------------------------------------
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

function chordSuffix([, third, fifth, seventh]) {
  let triad;
  if (third === 3 && fifth === 6) triad = '°';
  else if (third === 4 && fifth === 8) triad = '+';
  else {
    triad = { 2: 'sus2', 3: 'm', 4: '', 5: 'sus4' }[third] ?? '';
    if (fifth === 6) triad += '(b5)';
    if (fifth === 8) triad += '(#5)';
  }
  if (seventh === undefined) return triad;

  // Cifragem usada no Brasil: 7M = sétima maior.
  if (triad === '°') return seventh === 9 ? '°7' : seventh === 10 ? 'm7(b5)' : 'm(7M,b5)';
  if (triad === '+') return seventh === 11 ? '7M(#5)' : '7(#5)';
  if (triad === 'm') return { 9: 'm6', 10: 'm7', 11: 'm(7M)' }[seventh];
  if (triad === '') return { 9: '6', 10: '7', 11: '7M' }[seventh];
  return triad + ({ 9: '6', 10: '7', 11: '7M' }[seventh] ?? '');
}

function chordsFor(layer, size) {
  const notes = spellScale(layer);
  if (notes.length !== 7) return [];
  return notes.map((root, i) => {
    const tones = [0, 2, 4, 6].slice(0, size).map((o) => notes[(i + o) % 7]);
    const intervals = tones.map((t) => mod12(t.index - root.index));
    const accidental = root.degree.replace(/\d/g, '');
    let numeral = intervals[1] === 3 ? ROMAN[i].toLowerCase() : ROMAN[i];
    if (intervals[1] === 3 && intervals[2] === 6) numeral += '°';
    if (intervals[1] === 4 && intervals[2] === 8) numeral += '+';
    return {
      name: root.name + chordSuffix(intervals),
      numeral: accidental + numeral,
      root: root.index,
      tones,
    };
  });
}
