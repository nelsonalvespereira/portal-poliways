// Separação de texto e fórmulas LaTeX. Regras explicadas em components/TextoComFormulas.jsx.

// Divide o texto em pedaços { tipo: 'texto' | 'inline' | 'display', valor }.
export function separarFormulas(texto) {
  const partes = [];
  let buffer = '';
  let i = 0;
  const n = texto.length;

  const empurrarTexto = () => {
    if (buffer) partes.push({ tipo: 'texto', valor: buffer });
    buffer = '';
  };

  while (i < n) {
    const c = texto[i];

    // \$ fora de fórmula = cifrão literal
    if (c === '\\' && texto[i + 1] === '$') { buffer += '$'; i += 2; continue; }

    // \[ ... \]  e  \( ... \)
    if (c === '\\' && (texto[i + 1] === '[' || texto[i + 1] === '(')) {
      const fecha = texto[i + 1] === '[' ? '\\]' : '\\)';
      const fim = texto.indexOf(fecha, i + 2);
      if (fim !== -1) {
        empurrarTexto();
        partes.push({ tipo: texto[i + 1] === '[' ? 'display' : 'inline', valor: texto.slice(i + 2, fim) });
        i = fim + 2;
        continue;
      }
    }

    // $$ ... $$
    if (c === '$' && texto[i + 1] === '$') {
      const fim = texto.indexOf('$$', i + 2);
      if (fim !== -1 && fim > i + 2) {
        empurrarTexto();
        partes.push({ tipo: 'display', valor: texto.slice(i + 2, fim) });
        i = fim + 2;
        continue;
      }
    }

    // $ ... $  (regras para não pegar dinheiro)
    if (c === '$' && texto[i - 1] !== 'R' && texto[i + 1] && !/\s/.test(texto[i + 1])) {
      let j = i + 1;
      let fim = -1;
      while (j < n) {
        if (texto[j] === '\\') { j += 2; continue; }
        if (texto[j] === '$') {
          const antes = texto[j - 1];
          const depois = texto[j + 1];
          if (!/\s/.test(antes) && !(depois && /\d/.test(depois))) { fim = j; break; }
        }
        if (texto[j] === '\n') break;
        j += 1;
      }
      if (fim !== -1) {
        empurrarTexto();
        partes.push({ tipo: 'inline', valor: texto.slice(i + 1, fim) });
        i = fim + 1;
        continue;
      }
    }

    buffer += c;
    i += 1;
  }
  empurrarTexto();
  return partes;
}

// Versão em texto simples (para resumos de uma linha em listas): troca as fórmulas
// por algo legível sem KaTeX. Ex.: "$30^\circ$" -> "30°", "$\vec{a}$" -> "a", "$\frac{1}{2}$" -> "1/2".
const SIMBOLOS = {
  circ: '°', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π',
  rho: 'ρ', sigma: 'σ', omega: 'ω', Omega: 'Ω', phi: 'φ', cdot: '·', times: '×', div: '÷', pm: '±', leq: '≤', geq: '≥',
  le: '≤', ge: '≥', neq: '≠', approx: '≈', infty: '∞', to: '→', rightarrow: '→', sen: 'sen', cos: 'cos', tan: 'tg', tg: 'tg', log: 'log',
};
function latexParaTexto(f) {
  let s = f;
  for (let k = 0; k < 4; k += 1) {
    s = s
      .replace(/\\(?:text|mathrm|mathbf|operatorname|vec|overrightarrow|hat|bar|boldsymbol)\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1/$2')
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, '√$1')
      .replace(/\^\{([^{}]*)\}/g, '^$1')
      .replace(/_\{([^{}]*)\}/g, '$1');
  }
  return s
    .replace(/\\([a-zA-Z]+)/g, (m, nome) => (nome in SIMBOLOS ? SIMBOLOS[nome] : ''))
    .replace(/\^\s*°/g, '°').replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
    .replace(/\\[,;:! ]/g, ' ').replace(/[{}]/g, '').replace(/_/g, '')
    .replace(/\s+/g, ' ').trim();
}
export function textoSimples(texto) {
  if (!texto) return '';
  return separarFormulas(String(texto))
    .map((p) => (p.tipo === 'texto' ? p.valor : latexParaTexto(p.valor)))
    .join('')
    .replace(/\[(FIGURA|TABELA)\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
