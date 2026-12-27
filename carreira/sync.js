/* Sincroniza o progresso do Career OS e dos estudos entre aparelhos (Supabase).
   Local primeiro: a página continua lendo e gravando no navegador; este arquivo
   manda as mudanças para o banco e traz o que mudou em outro aparelho.
   Carregar no <head>, antes dos scripts da página. */
(function(){
'use strict';
var URL_DB = 'https://ijvfslilqwuttazquikm.supabase.co';
var PUB = 'sb_publishable_RQ3_ZuORhWztJGjs2bLmiw_AQC1gSyu'; // chave pública
var AUTH = 'sb-ijvfslilqwuttazquikm-auth-token';
var KEYS = ['career-estudos-v1','renan-career-os-v1','renan-rcc-oficinas-v1','renan-ingles-v1','renan-rcc-e5-v1'];
var K_TOKEN = 'career-sync-chave', K_META = 'career-sync-meta';
var LS = window.localStorage, setRaw = Storage.prototype.setItem;
var timer = null, rodando = null, denovo = false, status = 'local';

function get(k){ try { return LS.getItem(k); } catch(e){ return null; } }
function put(k, v){ try { setRaw.call(LS, k, v); } catch(e){} }
function parse(t){ try { return JSON.parse(t); } catch(e){ return null; } }
/* meta[k] = {rev: versão do banco que este aparelho conhece, base: conteúdo dela} */
function meta(){ return parse(get(K_META)) || {}; }
function setMeta(k, m){ var a = meta(); a[k] = m; put(K_META, JSON.stringify(a)); }

function canon(x){
  if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(function(k){ return JSON.stringify(k) + ':' + canon(x[k]); }).join(',') + '}';
  return JSON.stringify(x) || 'null';
}
function eq(a, b){ return canon(a) === canon(b); }
function obj(x){ return x && typeof x === 'object' && !Array.isArray(x); }

/* junção de três vias: b = última versão em comum, l = aqui, r = banco */
function merge(b, l, r, nome){
  if (eq(l, r) || r === undefined && b === undefined) return l;
  if (l === undefined && b === undefined) return r;
  if (b !== undefined){ if (eq(l, b)) return r; if (eq(r, b)) return l; }
  if (obj(l) && obj(r)){
    var o = {}, B = obj(b) ? b : {};
    Object.keys(Object.assign({}, r, l)).forEach(function(k){
      var v = merge(B[k], l[k], r[k], k); if (v !== undefined) o[k] = v;
    });
    return o;
  }
  if (Array.isArray(l) && Array.isArray(r)){
    var id = function(x){ return obj(x) && x.id !== undefined ? 'id:' + x.id : canon(x); };
    var ids = function(a){ return (a || []).map(id); };
    var bi = Array.isArray(b) ? ids(b) : [], li = ids(l), ri = ids(r);
    var out = r.filter(function(x){ var i = id(x); return li.indexOf(i) >= 0 || bi.indexOf(i) < 0; });
    l.forEach(function(x){ var i = id(x); if (ri.indexOf(i) < 0 && bi.indexOf(i) < 0) out.push(x); });
    if (out.every(function(x){ return typeof x === 'string'; })) out.sort();
    return out;
  }
  if (l === undefined || r === undefined) return l === undefined ? r : l;
  if (typeof l === 'number' && typeof r === 'number'){
    if (nome === 'spent' && typeof b === 'number') return Math.max(0, l + r - b);
    if (nome === 'lastLevel' || b === undefined) return Math.max(l, r);
    return l;
  }
  if (typeof l === 'boolean' && typeof r === 'boolean') return l || r;
  if (typeof l === 'string' && typeof r === 'string'){ // texto escrito nos dois lados: guarda os dois
    if (!l.trim()) return r;
    if (!r.trim() || l.indexOf(r) >= 0) return l;
    if (r.indexOf(l) >= 0) return r;
    if (!/^(\d{4}-\d\d-\d\d$|https?:)/.test(l)) return r + '\n\n' + l;
  }
  return b === undefined ? r : l;
}

function rpc(nome, args, jwt){
  return fetch(URL_DB + '/rest/v1/rpc/' + nome, {
    method: 'POST',
    headers: Object.assign({'Content-Type': 'application/json', apikey: PUB}, jwt ? {Authorization: 'Bearer ' + jwt} : {}),
    body: JSON.stringify(args)
  }).then(function(r){
    return r.text().then(function(t){
      if (!r.ok){ var e = new Error(t); e.status = r.status; e.code = (parse(t) || {}).code; throw e; }
      return parse(t);
    });
  });
}
function chave(){ return get(K_TOKEN); }

/* ---------- conectar o aparelho ---------- */
var convite = (/[#&]conectar=([0-9a-f]{64})/.exec(location.hash) || [])[1];
if (convite) history.replaceState(null, '', location.pathname + location.search);

function sessao(){ // login já feito no painel do casamento, neste navegador
  if (!get(AUTH)) return Promise.resolve(null);
  return new Promise(function(ok){
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = function(){
      window.supabase.createClient(URL_DB, PUB).auth.getSession().then(function(r){
        ok(r.data.session ? r.data.session.access_token : null);
      }, function(){ ok(null); });
    };
    s.onerror = function(){ ok(null); };
    document.head.appendChild(s);
  });
}
function parear(c){ return rpc('estudo_parear', {p_convite: c}).then(function(t){ put(K_TOKEN, t); }); }
function conectar(){
  if (chave()){ convite = null; return Promise.resolve(true); }
  var p = Promise.resolve();
  if (convite){ var c = convite; convite = null; p = parear(c).catch(function(e){ if (e.status) status = 'convite'; else convite = c; }); }
  return p.then(function(){
    if (chave()) return true;
    return sessao().then(function(jwt){
      if (!jwt) return false;
      return rpc('estudo_convidar', {}, jwt).then(parear).then(function(){ return true; }, function(){ return false; });
    });
  });
}

/* ---------- progresso ---------- */
/* O que veio de fora só é gravado no fim do ciclo, colado ao recarregamento da página:
   a página guarda o progresso em memória e, sem recarregar, gravaria a versão velha por cima. */
var fila = [];
function fecha(k, antes, novo, rev, mudou){
  if (mudou) fila.push({k: k, antes: antes, novo: novo, rev: rev});
  else { setMeta(k, {rev: rev, base: novo}); if (get(k) !== antes) denovo = true; }
}
function aplicar(){
  if (!fila.length) return;
  if (ocupado()){ pendente = true; return; }
  var n = 0;
  fila.forEach(function(f){
    if (get(f.k) !== f.antes){ denovo = true; return; }
    put(f.k, JSON.stringify(f.novo)); setMeta(f.k, {rev: f.rev, base: f.novo}); n++;
  });
  if (n) location.reload();
}
function syncKey(k, revs, tent){
  var m = meta()[k] || {rev: 0}, rev = revs[k] || 0, local = parse(get(k));
  if (local === null) local = undefined;
  var sujo = local !== undefined && !(m.rev && eq(local, m.base));
  if (rev === m.rev && !sujo) return Promise.resolve();
  var p = rev !== m.rev ? rpc('estudo_ler', {p_chave: chave(), p_k: k}) : Promise.resolve(m.rev ? {v: m.base, rev: m.rev} : null);
  return p.then(function(srv){
    var antes = get(k);
    local = parse(antes); if (local === null) local = undefined;
    var novo = srv ? merge(m.rev ? m.base : undefined, local, srv.v) : local;
    if (novo === undefined) return;
    var mudou = local === undefined || !eq(novo, local);
    if (srv && eq(novo, srv.v)){
      return fecha(k, antes, novo, srv.rev, mudou);
    }
    return rpc('estudo_salvar', {p_chave: chave(), p_k: k, p_v: novo, p_rev: srv ? srv.rev : 0}).then(function(r){
      if (!r.ok){
        if (tent >= 3) throw new Error('conflito');
        return rpc('estudo_revs', {p_chave: chave()}).then(function(n){ return syncKey(k, n, tent + 1); });
      }
      return fecha(k, antes, novo, r.rev, mudou);
    });
  });
}

/* ---------- imagens das entregas (só na página de estudos) ---------- */
var imgs = null; // {get(id), set(id, lista), ids()}
function toData(b){ return new Promise(function(ok, no){ var f = new FileReader(); f.onload = function(){ ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }
function toBlob(d){ return fetch(d).then(function(r){ return r.blob(); }); }
function pack(l){ return Promise.all(l.map(function(i){ return toData(i.blob).then(function(d){ return {name: i.name, data: d}; }); })); }
function unpack(l){ return Promise.all(l.map(function(i){ return toBlob(i.data).then(function(b){ return {name: i.name, blob: b}; }); })); }
function syncImg(id, revs, tent){
  var k = 'img:' + id, m = meta()[k] || {rev: 0, sujo: true}, rev = revs[k] || 0;
  if (rev === m.rev && !m.sujo) return Promise.resolve();
  if (rev !== m.rev && ocupado()){ pendente = true; return Promise.resolve(); }
  return imgs.get(id).then(pack).then(function(local){
    if (!rev && !local.length) return;
    var p = rev !== m.rev ? rpc('estudo_ler', {p_chave: chave(), p_k: k}) : Promise.resolve(null);
    return p.then(function(srv){
      var novo = local;
      if (srv){
        if (!m.sujo) novo = srv.v;
        else { novo = srv.v.slice(); local.forEach(function(i){ if (!novo.some(function(x){ return x.data === i.data; })) novo.push(i); }); }
      }
      var salva = srv && novo.length === srv.v.length ? Promise.resolve({ok: true, rev: srv.rev})
        : rpc('estudo_salvar', {p_chave: chave(), p_k: k, p_v: novo, p_rev: rev});
      return salva.then(function(r){
        if (!r.ok){
          if (tent >= 3) throw new Error('conflito');
          return rpc('estudo_revs', {p_chave: chave()}).then(function(n){ return syncImg(id, n, tent + 1); });
        }
        var atual = meta()[k] || {};
        if (atual.t !== m.t){ setMeta(k, {rev: r.rev, sujo: true, t: atual.t}); denovo = true; return; }
        return (srv ? unpack(novo).then(function(l){ return imgs.set(id, l); }) : Promise.resolve())
          .then(function(){ setMeta(k, {rev: r.rev, sujo: false, t: m.t}); });
      });
    });
  });
}

/* ---------- ciclo ---------- */
function ocupado(){
  if (document.querySelector('dialog[open]')) return true;
  var a = document.activeElement;
  return !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' && /^(text|number|url|search|)$/.test(a.getAttribute('type') || ''));
}
var pendente = false;
document.addEventListener('focusout', function(){ if (pendente) agenda(1500); });
document.addEventListener('close', function(){ if (pendente) agenda(1500); }, true);
window.addEventListener('storage', function(e){ // mudou em outra aba
  if (KEYS.indexOf(e.key) >= 0 && !ocupado()) location.reload();
});

function ciclo(){
  if (rodando){ denovo = true; return rodando; }
  denovo = false; pendente = false; fila = []; pinta('enviando');
  rodando = conectar().then(function(ok){
    if (!ok){ pinta(status === 'convite' ? 'convite' : 'local'); return; }
    return rpc('estudo_revs', {p_chave: chave()}).then(function(revs){
      var p = Promise.resolve();
      KEYS.forEach(function(k){ p = p.then(function(){ return syncKey(k, revs, 0); }); });
      return p.then(function(){
        if (!imgs) return;
        return imgs.ids().then(function(ids){
          Object.keys(revs).forEach(function(k){ if (k.indexOf('img:') === 0 && ids.indexOf(k.slice(4)) < 0) ids.push(k.slice(4)); });
          return ids.reduce(function(q, id){ return q.then(function(){ return syncImg(id, revs, 0); }); }, Promise.resolve());
        });
      }).then(function(){ pinta('ok'); aplicar(); });
    });
  }).catch(function(e){
    if (e.code === '42501'){ try { LS.removeItem(K_TOKEN); } catch(x){} pinta('local'); }
    else pinta('erro');
  }).then(function(){ rodando = null; if (denovo) agenda(300); });
  return rodando;
}
function agenda(ms){ clearTimeout(timer); timer = setTimeout(ciclo, ms); }

Storage.prototype.setItem = function(k, v){
  setRaw.call(this, k, v);
  if (this === LS && KEYS.indexOf(String(k)) >= 0) agenda(250);
};

/* ---------- aviso na página ---------- */
var TXT = {
  enviando: 'Sincronizando…',
  ok: 'Sincronizado. O que você marcar aqui aparece nos seus outros aparelhos.',
  erro: 'Sem conexão com o banco. Está salvo neste navegador e será enviado depois.',
  local: 'Este aparelho ainda não está conectado. Abra aqui o link gerado no botão "Conectar outro aparelho" de um que já esteja.',
  convite: 'Esse link já foi usado ou venceu. Gere outro em um aparelho conectado.'
};
function pinta(s){
  status = s;
  Array.prototype.forEach.call(document.querySelectorAll('[data-sync-status]'), function(e){ e.textContent = TXT[s]; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-sync-link]'), function(e){ e.hidden = !chave(); });
}
function gerar(btn){
  var rot = btn.textContent; btn.disabled = true;
  rpc('estudo_convidar', {p_chave: chave()}).then(function(c){
    var u = location.origin + '/carreira/estudos/#conectar=' + c;
    var cx = btn.parentNode.querySelector('[data-sync-url]');
    if (!cx){ cx = document.createElement('input'); cx.readOnly = true; cx.setAttribute('data-sync-url', ''); cx.setAttribute('aria-label', 'Link para conectar outro aparelho'); btn.after(cx); }
    cx.value = u; cx.select();
    return navigator.clipboard.writeText(u).then(function(){ btn.textContent = 'Link copiado · vale 1 aparelho, 7 dias'; }, function(){ btn.textContent = 'Copie o link ao lado'; });
  }).catch(function(){ btn.textContent = 'Não deu, tente de novo'; }).then(function(){
    btn.disabled = false; setTimeout(function(){ btn.textContent = rot; }, 6000);
  });
}

window.CareerSync = {
  imagens: function(api){ imgs = api; },
  imagemMudou: function(id){ var k = 'img:' + id, m = meta()[k] || {rev: 0}; setMeta(k, {rev: m.rev, sujo: true, t: Date.now() + Math.random()}); agenda(300); },
  agora: ciclo, _merge: merge
};
document.addEventListener('DOMContentLoaded', function(){
  document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-sync-link]'); if (b) gerar(b); });
  pinta(status); ciclo();
});
document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') agenda(200); });
window.addEventListener('online', function(){ agenda(200); });
})();
