// Plays every level with a scripted solution. Run: node lanternfolk/test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const sim = html.match(/<script id="sim">([\s\S]*?)<\/script>/)[1];
const G = new Function(sim + ';return {LEVELS,newGame,step,assign,release,isOver};')();

// [skill, lantern id, condition]
const walking = a => a.state === 'walk';
const past = x => a => walking(a) && a.dir === 1 && a.x >= x;
const solutions = [
  [['drill', 0, past(100)]],
  [['bore', 0, past(100)]],
  [['frost', 0, past(100)]],
  [0,1,2,3,4,5].map(i => ['glide', i, () => true]),
  [['bridge', 0, past(136)], ['chime', 1, past(100)], ['release', 1, (a, g) => g.agents.every(b => b.id !== 0 || b.x > 180)]],
  [['bloom', 0, past(156)]],
  [['drill', 0, past(100)], ['bore', 0, a => walking(a) && a.y === 112]],
  [['frost', 0, past(60)], ['bloom', 0, past(216)]],
  [['drill', 0, past(34)], ['frost', 0, a => walking(a) && a.y === 100], ['bore', 0, a => walking(a) && a.y >= 100 && a.x > 145],
   ['bloom', 0, a => past(234)(a) && a.y === 100]]
];

function play(level, actions, limit = 18 * 600) {
  const g = G.newGame(level), todo = actions.slice();
  while (!G.isOver(g) && g.tick < limit) {
    G.step(g);
    for (let i = 0; i < todo.length; i++) {
      const [skill, id, when] = todo[i];
      const a = g.agents.find(a => a.id === id);
      if (a && when(a, g) && (skill === 'release' ? G.release(g, id) : G.assign(g, id, skill))) todo.splice(i--, 1);
    }
  }
  return { saved: g.saved, lost: g.lost, unused: todo.map(t => t[0]), ticks: g.tick };
}

let failed = 0;
G.LEVELS.forEach((L, i) => {
  const solved = play(i, solutions[i]), idle = play(i, [], 18 * 180);
  const ok = solved.saved >= L.need && idle.saved < L.need;
  if (!ok) failed++;
  console.log(ok ? 'PASS' : 'FAIL', i + 1, L.name, `need ${L.need}/${L.count}`, 'solved:', JSON.stringify(solved), 'no input saves:', idle.saved);
});
process.exit(failed ? 1 : 0);
