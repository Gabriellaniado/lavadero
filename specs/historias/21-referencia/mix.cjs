const { chromium } = require('/home/gabriel/orca/workspaces/Lavadero/piddock/node_modules/@playwright/test');
const P = [
 {n:47,c:'Ana Gómez',t:'$12.500',f:'Falta $7.500',ok:false,e:'Listo',d:'hace 3 días'},
 {n:48,c:'Martín Ruiz',t:'$8.000',f:'Pagado',ok:true,e:'Recibido',d:'ayer'},
 {n:49,c:'Lucía Fernández',t:'$5.400',f:'Falta $5.400',ok:false,e:'Recibido',d:'hoy'}];
const tabs = ['Pendientes 3','Recibido 2','Listo 1','Entregado'];
const page = v => `<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box;margin:0}
body{width:390px;height:780px;overflow:hidden;position:relative;background:${v.bg};color:${v.ink};font-family:'DejaVu Sans Mono','Liberation Mono',monospace}
header{padding:15px 18px;letter-spacing:3px;font-weight:700;background:${v.head};color:${v.headInk};border-radius:0 0 26px 26px}
.p{padding:18px 16px}.row{display:flex;justify-content:space-between;align-items:center}
h1{font-size:24px;letter-spacing:1px}.new{background:${v.cta};color:#fff;padding:12px 16px;font-weight:700;border-radius:99px}
.s{margin-top:15px;background:${v.card};border-radius:99px;padding:14px 18px;color:${v.soft};font-size:13px;box-shadow:0 4px 14px ${v.sh}}
.tabs{display:flex;gap:8px;margin:14px 0 16px;white-space:nowrap}
.tabs span{padding:11px 11px;border-radius:99px;font-size:12px;background:${v.card}}
.tabs span:first-child{background:${v.ink};color:${v.card}}
.t{display:flex;gap:13px;align-items:center;background:${v.card};margin-bottom:13px;border-radius:30px;padding:14px;box-shadow:0 6px 18px ${v.sh};position:relative;min-height:116px}
.b{width:88px;height:88px;border-radius:50%;flex:none;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;
 background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.95) 0 8%,transparent 9%),radial-gradient(circle at 45% 40%,${v.b1} 0 45%,${v.b2} 100%);
 box-shadow:inset -5px -6px 12px ${v.sh}}
.b:before,.b:after{content:'';position:absolute;border-radius:50%;background:${v.b2};opacity:.7}
.b:before{width:19px;height:19px;right:-7px;top:-2px}.b:after{width:10px;height:10px;right:-9px;top:23px}
.b small{font-size:9px;letter-spacing:2px;margin-top:6px}.b strong{font-size:34px;line-height:1.05;color:${v.num}}
.in{flex:1;min-width:0;align-self:stretch;padding-top:4px}.in h3{font-size:14.5px}.in p{font-size:11px;color:${v.soft};margin-top:4px}
.money{margin-top:9px;font-size:19px;font-weight:700}
.sello{position:absolute;right:16px;bottom:13px;transform:rotate(-7deg);border:3px double;padding:4px 7px;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;border-radius:99px}
.debe{color:${v.debe}}.ok{color:#1d7a4a}
nav{position:absolute;bottom:0;left:0;right:0;display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:9px;background:${v.card};border-radius:28px 28px 0 0;box-shadow:0 -4px 18px ${v.sh}}
nav b{display:flex;align-items:center;justify-content:center;height:54px;font-size:14px;border-radius:99px}nav b:nth-child(2){background:${v.cta};color:#fff}
</style><header>LAVADERO</header><div class=p><div class=row><h1>Pedidos</h1><span class=new>+ NUEVO</span></div><div class=s>Buscar por #, cliente o teléfono</div>
<div class=tabs>${tabs.map(t=>`<span>${t}</span>`).join('')}</div>
${P.map(p=>`<div class=t><div class=b><small>BOLSA</small><strong>${p.n}</strong></div><div class=in><h3>${p.c}</h3><p>${p.e} · ${p.d}</p><div class=money>${p.t}</div></div><span class="sello ${p.ok?'ok':'debe'}">${p.f}</span></div>`).join('')}
</div><nav><b>Pedidos</b><b>+ Nuevo</b><b>Caja</b></nav>`;
const V = {
 'D1-papel': {bg:'#e9e4d6',ink:'#1f2a44',head:'#1f2a44',headInk:'#f7f3e8',cta:'#c2362b',card:'#fffdf6',soft:'#6b6f7c',sh:'rgba(31,42,68,.10)',b1:'#f6dcd5',b2:'#e7b6ad',num:'#a92b22',debe:'#b02f25'},
 'D2-celeste': {bg:'#e8f6f5',ink:'#0f3d46',head:'#0f3d46',headInk:'#e8f6f5',cta:'#0d7c86',card:'#ffffff',soft:'#5d7b80',sh:'rgba(13,124,134,.12)',b1:'#d5f1f0',b2:'#9fdedd',num:'#0a5f67',debe:'#a33a1d'}};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  for (const [k, v] of Object.entries(V)) { await p.setContent(page(v)); await p.screenshot({ path: `${__dirname}/${k}.png` }); }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
