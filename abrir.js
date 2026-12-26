// Abre o app criptografado com a chave que vem depois do # no link.
const GUARDA = 'calculadora-preco:chave', $ = id => document.getElementById(id);
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// No iPhone, sem manifesto, o ícone guarda o endereço inteiro, com a chave.
if (!ios) document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }));

const pegar = t => (/(?:^|[#&])k=([\w-]{43})(?:$|&)/.exec(t) || /^([\w-]{43})$/.exec(t.trim()) || [])[1];
const ler = () => { try { return localStorage.getItem(GUARDA); } catch { return null; } };
const url = (texto, type) => URL.createObjectURL(new Blob([texto], { type }));
let aberto = false;

function porta(msg) { $('porta-msg').textContent = msg; $('porta').hidden = false; }

async function decifrar(dados, chave) {
  const raw = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dados.slice(0, 12) }, k, dados.slice(12));
  return JSON.parse(new TextDecoder().decode(claro));
}

async function abrir(chaves) {
  if (aberto) return;
  chaves = [...new Set(chaves.filter(Boolean))];
  if (!chaves.length) return porta('Para entrar, abra pelo link que você recebeu ou cole o link aqui.');
  let dados;
  try { const r = await fetch('app.bin'); if (!r.ok) throw 0; dados = await r.arrayBuffer(); }
  catch { return porta('Não foi possível carregar. Confira a internet e tente de novo.'); }
  for (const chave of chaves) {
    let app;
    try { app = await decifrar(dados, chave); } catch { continue; }
    if (aberto) return;
    aberto = true;
    try { localStorage.setItem(GUARDA, chave); } catch {}
    history.replaceState(null, '', '#k=' + chave);
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: url(app.css, 'text/css') });
    await new Promise(ok => { css.onload = css.onerror = ok; document.head.append(css); });
    document.body.innerHTML = app.body;
    document.body.dataset.tab = 'calc';
    $('porta-css').remove();
    await import(url(app.js.replace('./calc.js', url(app.calc, 'text/javascript')), 'text/javascript'));
    return;
  }
  porta('Este link não vale mais ou está incompleto. Peça o link atual.');
}

$('porta-form').addEventListener('submit', e => { e.preventDefault(); abrir([pegar($('porta-link').value) || 'x']); });
addEventListener('hashchange', () => abrir([pegar(location.hash)]));
abrir([pegar(location.hash), ler()]);
