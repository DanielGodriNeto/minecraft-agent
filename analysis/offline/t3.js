const { load, pTwo } = require('./lib')
const P = ['branchY', 'spacing', 'tunnelLength', 'returnAt', 'woodStock', 'fleeHealth']
const solve = (A, b) => { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;[M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j] } } return M.map((r, i) => r[n] / r[i]) }
const inv = A => A.map((_, i) => solve(A, A.map((_, j) => +(i === j))).map(x => x)).map((c, i, m) => m.map(r => r[i])) // colunas -> matriz
function logit(X, y) { // IRLS, X com coluna 1
  const k = X[0].length; let b = Array(k).fill(0), H
  for (let it = 0; it < 50; it++) { const g = Array(k).fill(0); H = Array.from({ length: k }, () => Array(k).fill(0))
    for (let i = 0; i < X.length; i++) { let eta = 0; for (let j = 0; j < k; j++) eta += X[i][j] * b[j]; const p = 1 / (1 + Math.exp(-eta)), w = p * (1 - p) + 1e-9; for (let j = 0; j < k; j++) { g[j] += X[i][j] * (y[i] - p); for (let l = 0; l < k; l++) H[j][l] += w * X[i][j] * X[i][l] } }
    for (let j = 1; j < k; j++) { H[j][j] += 1e-3; g[j] -= 1e-3 * b[j] }
    const d = solve(H, g); b = b.map((v, j) => v + d[j]); if (Math.max(...d.map(Math.abs)) < 1e-8) break }
  const C = inv(H); return { b, se: b.map((_, j) => Math.sqrt(C[j][j])) } }
function fit(name, rs, ctrl) {
  const mu = P.map(p => rs.reduce((s, r) => s + r.params[p], 0) / rs.length), sd = P.map((p, i) => Math.sqrt(rs.reduce((s, r) => s + (r.params[p] - mu[i]) ** 2, 0) / rs.length))
  const lv = ctrl.map(c => [...new Set(rs.map(c.f))].sort().slice(1)) // niveis de dummy (1o = referencia)
  const X = rs.map(r => [1, ...P.map((p, i) => (r.params[p] - mu[i]) / sd[i]), ...ctrl.flatMap((c, ci) => lv[ci].map(l => +(c.f(r) === l)))]), y = rs.map(r => +(r.deposited > 0))
  const m = logit(X, y); console.log(`\n### ${name}  n=${rs.length} taxa=${(y.reduce((a, b) => a + b) / y.length).toFixed(3)} controles=${ctrl.map(c => c.n).join(',') || 'nenhum'}`)
  console.log('param | faixa | coef/DP | OR/DP [IC95] | z | p')
  P.forEach((p, i) => { const c = m.b[i + 1], s = m.se[i + 1], z = c / s; const lo = Math.min(...rs.map(r => r.params[p])), hi = Math.max(...rs.map(r => r.params[p]))
    console.log(`${p} | ${lo}..${hi} (DP=${sd[i].toFixed(2)}) | ${c.toFixed(3)} | ${Math.exp(c).toFixed(2)} [${Math.exp(c - 1.96 * s).toFixed(2)}, ${Math.exp(c + 1.96 * s).toFixed(2)}] | ${z.toFixed(2)} | ${pTwo(z).toFixed(3)}${Math.abs(z) > 2 ? '  <-- |z|>2' : ''}`) }) }
const L = load().filter(r => r.params && P.every(p => Number.isFinite(r.params[p])))
const fixes = /(branchY|spacing|tunnelLength|returnAt|woodStock|fleeHealth)=/
const ok = L.filter(r => !fixes.test(r.arm || ''))
console.log('runs com params:', L.length, '| sem arm que fixa parametro:', ok.length)
const diff = { n: 'dificuldade', f: r => r.difficulty }, scen = { n: 'cenario', f: r => r.scenario || 'full' }, cc = {}; ok.forEach(r => cc[r.commit] = (cc[r.commit] || 0) + 1)
const com = { n: 'commit(n>=40, resto=outro)', f: r => (cc[r.commit] >= 40 ? r.commit : 'outro') }
fit('A. completos, arm vazio (baseline), so dificuldade', ok.filter(r => !r.scenario && !r.arm), [diff])
fit('B. todos os runs validos, controle dificuldade+cenario', ok, [diff, scen])
fit('C. como B + dummy de commit (ridge 1e-3 por quase-colinearidade) (confunde com versao do bot)', ok, [diff, scen, com])
fit('D. so cenario s1 (curto, 1 diamante)', ok.filter(r => r.scenario === 's1'), [])
const bn = ok.filter(r => !r.scenario && !r.arm); console.log('\nA: n por dificuldade', ['easy', 'normal'].map(d => d + '=' + bn.filter(r => r.difficulty === d).length).join(' '))
