'use strict';

// The array order is also the order of layers and ingredients in the spoken answer.
const dishes = [
  ['olivier', 'Olivier salad', '#929968', 'The Olivier Salad Ambassador'],
  ['mandarins', 'Mandarins', '#d98c43', 'The Mandarin Millionaire'],
  ['herring', 'Herring under a fur coat', '#a45375'],
  ['aspic', 'Meat jelly (aspic)', '#b89a68'],
  ['caviar', 'Red caviar sandwiches', '#cc7257', 'The Caviar VIP'],
  ['alcohol', 'Alcohol', '#864e63', 'The Life of the Party'],
  ['mayo', 'Mayo-based salads', '#d5bf8e'],
  ['chicken', 'Roast chicken', '#b98449', 'The Festive Feast Expert'],
  ['sprats', 'Sprat sandwiches', '#86908a'],
  ['crab', 'Crab salad', '#d6a18a'],
  ['cold-cuts', 'Cold cuts and cheese', '#b37977'],
  ['napoleon', 'Napoleon cake', '#e1cdab', 'The Dessert Royalty'],
  ['chocolates', 'Chocolates', '#886854', 'The Chocolate Champion'],
  ['pickles', 'Pickles', '#73876a']
];

const byId = id => document.getElementById(id);
const values = dishes.map(() => 0);
const cards = [], bands = [];
const step = 5;
let showAnswer = true, soundOn = true, audio;
const total = () => values.reduce((sum, value) => sum + value, 0);

function controls(index) {
  const [file, name, colour] = dishes[index];
  const card = document.createElement('article');
  card.className = 'dish';
  card.style.setProperty('--swatch', colour);
  card.innerHTML = `<button class="food-art" type="button" aria-label="Add 5% of ${name}">
      <img src="assets/${file}.webp" alt="" draggable="false">
    </button>
    <h3>${name}</h3>
    <div class="stepper" role="group" aria-label="${name} percentage">
      <button class="minus" type="button" aria-label="Remove 5% of ${name}">−</button>
      <output aria-label="${name} share">0%</output>
      <button class="plus" type="button" aria-label="Increase ${name} by 5%">+</button>
    </div>`;
  const art = card.querySelector('.food-art');
  const plus = card.querySelector('.plus');
  const minus = card.querySelector('.minus');
  art.onclick = plus.onclick = () => change(index, step);
  minus.onclick = () => change(index, -step);
  cards.push({card, art, plus, minus, value:card.querySelector('output')});
  const band = document.createElement('span');
  band.className = 'band';
  band.style.backgroundColor = colour;
  byId('layers').append(band);
  bands.push(band);
  return card;
}

function speakableAnswer() {
  const parts = dishes.flatMap(([,name], i) => {
    if (!values[i]) return [];
    return values[i] + '% ' + (i === 0 ? name : name.toLowerCase());
  });
  if (!parts.length) return '';
  const last = parts.pop();
  return 'I consist of ' + (parts.length ? parts.join(', ') + ' and ' : '') + last + '.';
}

function nickname() {
  const max = Math.max(...values);
  const winners = dishes.filter((_, i) => values[i] === max);
  return (winners.length === 1 && winners[0][3]) || 'The Festive Foodie';
}

function playCue(complete) {
  if (!soundOn || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const notes = complete ? [659.25, 987.77] : [420];
    for (const [i, hz] of notes.entries()) {
      const osc = audio.createOscillator(), gain = audio.createGain();
      const start = audio.currentTime + i * .075, duration = complete ? .45 : .07;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, start);
      if (!complete) osc.frequency.exponentialRampToValueAtTime(hz / 2, start + duration);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(complete ? .055 : .035, start + .009);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(start); osc.stop(start + duration);
      osc.onended = () => {osc.disconnect(); gain.disconnect();};
    }
  } catch { /* The game also runs on browsers with audio disabled. */ }
}

function render() {
  const sum = total(), complete = sum === 100;
  byId('layers').style.setProperty('--filled', sum + '%');
  let bottom = 0;
  cards.forEach(({card, art, plus, minus, value}, i) => {
    const v = values[i];
    value.textContent = v + '%';
    plus.disabled = art.disabled = complete;
    minus.disabled = v === 0;
    card.classList.toggle('chosen', v > 0);
    bands[i].style.bottom = bottom + '%';
    bands[i].style.height = v + '%';
    bottom += v;
  });
  byId('total').textContent = sum;
  byId('remaining').textContent = complete ? '100% festive!' : (100 - sum) + '% left to fill';
  const answer = byId('answer');
  answer.textContent = showAnswer ? speakableAnswer() : '';
  answer.hidden = !showAnswer || sum === 0;
  byId('toggle-answer').textContent = showAnswer ? 'Hide my answer' : 'Show my answer';
  byId('toggle-answer').setAttribute('aria-expanded', String(showAnswer));
  byId('finished').hidden = !complete;
  byId('nickname').textContent = complete ? nickname() : '';
  byId('game').classList.toggle('complete', complete);
}

function change(i, amount) {
  const sum = total();
  if (values[i] + amount < 0 || sum + amount > 100) return;
  values[i] += amount;
  render();
  const filled = sum + amount;
  playCue(filled === 100);
  byId('status').textContent = dishes[i][1] + ', ' + values[i] + '%. ' +
    (filled === 100 ? 'Your holiday recipe is complete! ' + nickname() : (100 - filled) + '% left to fill.');
}

dishes.forEach((_, i) => byId(i < 7 ? 'foods-left' : 'foods-right').append(controls(i)));
for (let i = 0; i < 12; i++) {
  const speck = document.createElement('i');
  speck.style.cssText = '--x:' + (12 + (i * 37) % 79) + '%;--y:' + (12 + (i * 23) % 76) + '%;--delay:' + (i % 4) * .075 + 's';
  byId('sparkles').append(speck);
}
byId('toggle-answer').onclick = () => {showAnswer = !showAnswer; render();};
byId('sound').onclick = () => {
  soundOn = !soundOn;
  byId('sound').setAttribute('aria-pressed', String(soundOn));
  byId('sound').querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
  if (!soundOn && audio?.state === 'running') audio.suspend().catch(() => {});
};
byId('restart').onclick = () => {
  values.fill(0); showAnswer = true; byId('example').open = false;
  render(); byId('status').textContent = 'New recipe. 100% left to fill.';
};
render();
