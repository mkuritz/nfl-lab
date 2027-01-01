/* NFL Hub Game Center (preview 0101, additive). Opens inside the Hub at index.html#game-center, the same way
   Strengths & Weaknesses, Unit Board and Opportunity Board open inside the Hub. Display only; reads existing files:
   data/nfl.json (slate, scores, market line/total), data/v2.json (weather, props, model chance), data/teams_v2.json (unit grades),
   Bet Lab analyst_nfl.json (Power Index game margin = our line, injuries, who gains usage), Bet Lab football_live.json (live/final).
   Existing sections are not changed: this file only adds its own panel and hides the home sections while #game-center is open. */
(function(){'use strict';
if(window.__nflGC)return;window.__nflGC=1;
var BL='https://betlab.sportslabshq.com/';
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function J(u){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})}
function V(t){return t==='LA'?'LAR':t==='WAS'?'WSH':t}
function K(t){return t==='LAR'?'LA':t==='WSH'?'WAS':t}
var ET='America/New_York';
function etDay(iso){return new Date(iso).toLocaleDateString('en-CA',{timeZone:ET})}
function etDow(iso){return new Date(iso).toLocaleDateString('en-US',{timeZone:ET,weekday:'short'})}
function etWhen(iso){return new Date(iso).toLocaleString('en-US',{timeZone:ET,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET'}
function fmtSpread(fav,pts){if(pts==null)return '—';if(Math.abs(pts)<0.05)return 'Pick';return fav+' -'+(Math.round(Math.abs(pts)*10)/10).toFixed(1)}
function price(n){return n==null?'No price':(n>0?'+':'')+n}

var CSS='#gc{color:var(--txt,#e6e9ef);padding:4px 0 20px}'+
'#gc .gc-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 12px;margin:6px 0 4px}#gc h2{margin:0;font-size:20px}#gc .gc-sub{color:#8a93a6;font-size:12.5px}'+
'#gc .gc-days{display:flex;gap:8px;overflow-x:auto;padding:10px 0 6px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}'+
'#gc .gc-pill{flex:0 0 auto;min-height:44px;padding:8px 16px;border-radius:999px;background:#111827;border:1px solid #2a3446;color:#cbd5e1;font:800 13px inherit;cursor:pointer;white-space:nowrap;touch-action:manipulation}'+
'#gc .gc-pill.on{background:#38d0f022;border-color:#38d0f0;color:#38d0f0}#gc .gc-pill small{font-weight:600;opacity:.8;margin-left:4px}'+
'#gc .gc-pill:focus-visible,#gc .gc-game>summary:focus-visible,#gc .gc-tab:focus-visible{outline:2px solid #38d0f0;outline-offset:2px}'+
'#gc .gc-list{display:grid;gap:10px;margin-top:6px}'+
'#gc .gc-game{background:#0f1729;border:1px solid #23314f;border-radius:14px;overflow:hidden}'+
'#gc .gc-game>summary{list-style:none;cursor:pointer;padding:12px 14px;display:grid;gap:8px}#gc .gc-game>summary::-webkit-details-marker{display:none}'+
'#gc .gc-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#gc .gc-teams{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px}#gc .gc-teams img{width:26px;height:26px;object-fit:contain}'+
'#gc .gc-badge{font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px;letter-spacing:.03em}#gc .gc-live{background:#5b1a22;color:#fca5a5}#gc .gc-final{background:#1f2a44;color:#cbd5e1}#gc .gc-up{background:#0f2a3d;color:#9fdcff}'+
'#gc .gc-when{margin-left:auto;color:#8a93a6;font-size:12px}'+
'#gc .gc-chips{display:flex;flex-wrap:wrap;gap:6px}#gc .gc-chip{font-size:12px;border-radius:999px;padding:4px 10px;background:#141d33;border:1px solid #23314f;color:#cbd5e1}#gc .gc-chip b{color:#e6e9ef}'+
'#gc .gc-more{font-size:12px;color:#38d0f0;font-weight:700}#gc .gc-game[open] .gc-more .a{display:none}#gc .gc-game:not([open]) .gc-more .b{display:none}'+
'#gc .gc-body{border-top:1px solid #23314f;padding:10px 14px 14px}'+
'#gc .gc-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px}#gc .gc-tab{flex:0 0 auto;min-height:40px;padding:7px 14px;border-radius:999px;background:#111827;border:1px solid #2a3446;color:#cbd5e1;font:700 12.5px inherit;cursor:pointer}'+
'#gc .gc-tab.on{background:#1f2a52;border-color:#60a5fa;color:#fff}'+
'#gc h4{margin:12px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:#38d0f0}'+
'#gc .gc-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:700px){#gc .gc-grid{grid-template-columns:1fr}}'+
'#gc .gc-box{background:#111a2e;border-radius:10px;padding:8px 10px}#gc .gc-box>b{font-size:13px}'+
'#gc .er{display:grid;grid-template-columns:1fr auto;gap:2px 8px;margin:6px 0;font-size:13px}#gc .er .bar{grid-column:1/3;display:flex;height:6px;border-radius:3px;overflow:hidden;background:#23314f}#gc .er .bar i{display:block}'+
'#gc .pos{color:#8ee04a}#gc .neg{color:#ff5d6c}#gc .mut{color:#8a93a6}#gc .sm{font-size:12px}'+
'#gc ul{margin:4px 0;padding-left:18px}#gc li{margin:4px 0;font-size:13px}'+
'#gc .gc-st{font-size:10.5px;font-weight:800;border-radius:5px;padding:1px 6px;background:#2a3346;color:#cbd5e1}#gc .gc-st.out{background:#5b1a22;color:#fca5a5}#gc .gc-st.q{background:#4a3b12;color:#fcd34d}'+
'#gc table{border-collapse:collapse;width:100%;font-size:12.5px}#gc th,#gc td{padding:6px 6px;border-bottom:1px solid #1d2535;text-align:left;white-space:nowrap}#gc th{color:#8a93a6;font-size:11px;text-transform:uppercase}'+
'#gc .wrap{overflow-x:auto}#gc .gc-np{color:#8a93a6;font-style:italic}'+
'#gc .gc-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#gc .gc-links a{display:inline-flex;align-items:center;min-height:40px;padding:6px 14px;border-radius:999px;background:#111827;border:1px solid #2a3446;color:#cbd5e1;text-decoration:none;font-weight:700;font-size:12.5px}'+
'#gc .gc-kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}#gc .gc-kv div{background:#111a2e;border-radius:10px;padding:8px 10px;font-size:11px;color:#8a93a6}#gc .gc-kv b{display:block;font-size:15px;color:#e6e9ef;margin-top:2px}'+
'body.gc-on .w>*:not(header):not(#gc-root):not(footer):not(#sl-modal-root){display:none!important}body.gc-on .w{max-width:1240px}';

var D=null,loading=null,root=null,st={day:null,open:{},tab:{}};
function gcLoad(){if(D)return Promise.resolve(D);if(loading)return loading;var v=Math.floor(Date.now()/3e5);
 loading=Promise.all([J('data/nfl.json?v='+v),J('data/v2.json?v='+v),J('data/teams_v2.json?v='+v),J(BL+'data/analyst_nfl.json?v='+v),J(BL+'data/football_live.json?v='+Math.floor(Date.now()/6e4))]).then(function(R){
  D={nfl:R[0]||{games:[]},v2:R[1]||{},tv2:R[2]||{},an:R[3]||{},live:R[4]||{}};return D});return loading}
function isGC(){return /^#game-center(\/|$|\?)/.test(location.hash)}
function ensure(){if(!document.getElementById('gccss')){var s=document.createElement('style');s.id='gccss';s.textContent=CSS;document.head.appendChild(s)}
 if(!root){root=document.createElement('section');root.id='gc-root';root.hidden=true;var hp=document.getElementById('hp-root');var hd=document.querySelector('.w>header');
  if(hp)hp.after(root);else if(hd)hd.after(root);else document.body.prepend(root)}}

function games(){return (D.nfl.games||[]).filter(function(g){return g.away&&g.home}).map(function(g){return g}).sort(function(a,b){return String(a.date).localeCompare(String(b.date))})}
function status(g){var L=(D.live.games||{})[String(g.id)];var state=(L&&L.state)||g.state;var detail=(L&&L.detail)||g.status||'';
 var sc=function(side,ab){if(L&&L.teams&&L.teams[ab]&&L.teams[ab].score!=null)return L.teams[ab].score;return g[side]&&g[side].score};
 if(state==='post')return {k:'final',label:/final/i.test(detail)?detail:'Final',a:sc('away',g.away.abbr),h:sc('home',g.home.abbr)};
 if(state==='in')return {k:'live',label:'LIVE'+(detail?' · '+detail:''),a:sc('away',g.away.abbr),h:sc('home',g.home.abbr)};
 return {k:'pre',label:'Upcoming'}}
function dayKey(g){var d=etDow(g.date);return d==='Sat'?'sat':d==='Sun'?'sun':d==='Mon'?'mon':'other'}
function defaultDay(G){var now=Date.now();var up=G.filter(function(g){return status(g).k!=='final'&&Date.parse(g.date)+4*3600e3>now});
 var pool=up.length?up:G;for(var i=0;i<pool.length;i++){var k=dayKey(pool[i]);if(k!=='other')return k}return 'all'}
function rowsFor(g){return (D.v2.rows||[]).filter(function(r){return String(r.game)===String(g.id)})}
function unit(u,t){var x=(D.tv2.units||{})[u];return x&&x[K(t)]!=null?x[K(t)]:null}
function edgeRow(lb,ot,ov,dt,dv){if(ov==null||dv==null)return '';var d=ov-dv,a=Math.round(ov/(ov+dv||1)*100);
 return '<div class="er"><span>'+lb+'</span><b class="'+(d>=15?'pos':d<=-15?'neg':'')+'">'+(d>0?'+':'')+d+'</b><span class="mut sm" style="grid-column:1/3">'+E(ot)+' '+ov+' vs '+E(dt)+' '+dv+'</span><div class="bar"><i style="width:'+a+'%;background:#38d0f0"></i><i style="width:'+(100-a)+'%;background:#ff8a5b"></i></div></div>'}
function edges(o,d){var h=edgeRow('O-line pass block vs pass rush',o,unit('Pass block',o),d,unit('Pass rush',d))+edgeRow('Run game vs run defense',o,unit('Rush',o),d,unit('Run defense',d))+edgeRow('Pass game vs coverage',o,unit('Pass',o),d,unit('Coverage',d))+edgeRow('Receivers vs coverage',o,unit('Receiving',o),d,unit('Coverage',d));
 return '<div class="gc-box"><b><span data-nflteam="'+E(o)+'">'+E(o)+'</span> offense vs <span data-nflteam="'+E(d)+'">'+E(d)+'</span> defense</b>'+(h||'<div class="mut sm">Unit grades not available yet.</div>')+'</div>'}
function lines(g){var a=g.away.abbr,h=g.home.abbr;var tg=(D.an.tpi_games||[]).filter(function(x){return x.week===(D.nfl.week||x.week)&&((V(x.away)===a&&V(x.home)===h))})[0];
 var ours=null;if(tg&&tg.home_margin!=null){var m=tg.home_margin;ours={fav:m>0?h:a,pts:Math.abs(m),home:m}}
 var mk=null;if(g.line){var mm=/^([A-Z]+)\s*(-?[\d.]+)/.exec(g.line);if(mm)mk={fav:V(mm[1]),pts:Math.abs(+mm[2])}}
 return {ours:ours,mkt:mk,total:g.total,tg:tg}}
function lineTxt(L){var o=L.ours?fmtSpread(L.ours.fav,L.ours.pts):'—',m=L.mkt?fmtSpread(L.mkt.fav,L.mkt.pts):(L.mkt===null?'—':'—');
 var gap='';if(L.ours&&L.mkt){var oh=L.ours.home;var mh=L.mkt.fav===undefined?null:null;gap=''}
 return {o:o,m:m}}
function marketHomeMargin(g,L){if(!L.mkt)return null;return L.mkt.fav===g.home.abbr?L.mkt.pts:-L.mkt.pts}
function wxFor(g){var r=rowsFor(g).filter(function(x){return x.wx})[0];return r?r.wx:null}
function wxTxt(w){if(!w)return 'Weather not available yet';if(w.dome)return 'Dome';var p=[w.temp!=null?Math.round(w.temp)+'°F':null,w.wind!=null?'wind '+Math.round(w.wind)+' mph':null,w.gust!=null&&w.gust>=20?'gusts '+Math.round(w.gust):null,w.precip_type&&w.precip_type!=='none'?w.precip_type+(w.pop!=null?' '+Math.round(w.pop)+'%':''):(w.pop!=null&&w.pop>=30?'precip '+Math.round(w.pop)+'%':null)].filter(Boolean);return p.join(', ')||'Weather not available yet'}
function injList(t){var A=D.an.injuries||{};var L=A[t]||A[K(t)]||[];if(!L.length)L=((D.v2.inj||{})[t]||[]).map(function(p){return {name:p.n,pos:p.pos,status:p.st,note:p.d,id:p.id}});
 return L.filter(function(p){return /Out|Doubtful|Questionable|IR|Injured Reserve|Suspen/i.test(p.status||'')&&!/season/i.test(p.status||'')})}
function cascade(t){return (D.an.inj_by_team||[]).filter(function(x){return V(x.team)===t})[0]}
function stCls(s){return /Out|Doubtful|IR|Injured|Suspen/i.test(s)?'out':/Questionable/i.test(s)?'q':''}
function pid(name,t){var r=(D.v2.rows||[]).filter(function(x){return x.name===name&&x.team===t})[0];return r?r.aid:null}
function pname(name,t,id){id=id||pid(name,t);return id?'<span class="nfp" data-nfp="'+E(id)+'" role="link" tabindex="0">'+E(name)+'</span>':E(name)}

function summaryChips(g){var L=lines(g),lt=lineTxt(L),w=wxFor(g),s=status(g);var inj=[g.away.abbr,g.home.abbr].map(function(t){return injList(t).filter(function(p){return p.starter!==false}).length});
 var props=rowsFor(g),priced=props.filter(function(r){return r.best!=null}).length;
 var h='';
 if(s.k!=='pre')h+='<span class="gc-chip">Score <b>'+E(g.away.abbr)+' '+E(s.a)+' · '+E(g.home.abbr)+' '+E(s.h)+'</b></span>';
 h+='<span class="gc-chip">Market <b>'+E(g.line||'—')+'</b>'+(g.total!=null?' · O/U <b>'+E(g.total)+'</b>':'')+'</span>';
 h+='<span class="gc-chip">Our line <b>'+E(lt.o)+'</b></span>';
 h+='<span class="gc-chip">'+E(wxTxt(w))+'</span>';
 h+='<span class="gc-chip">Injuries <b>'+inj[0]+'</b> '+E(g.away.abbr)+' · <b>'+inj[1]+'</b> '+E(g.home.abbr)+'</span>';
 h+='<span class="gc-chip">Props <b>'+props.length+'</b> · '+(priced?priced+' priced':'<span class="gc-np">No price</span>')+'</span>';
 return h}
function logo(g,side){var u=g[side]&&g[side].logo;return u?'<img alt="" loading="lazy" src="'+E(u)+'">':''}
function card(g){var s=status(g),k=g.away.abbr+'@'+g.home.abbr,open=!!st.open[k];
 return '<details class="gc-game" data-k="'+E(k)+'"'+(open?' open':'')+'><summary><div class="gc-top"><span class="gc-teams">'+logo(g,'away')+'<span data-nflteam="'+E(g.away.abbr)+'">'+E(g.away.abbr)+'</span> <span class="mut">@</span> '+logo(g,'home')+'<span data-nflteam="'+E(g.home.abbr)+'">'+E(g.home.abbr)+'</span></span>'+
  '<span class="gc-badge gc-'+s.k+'">'+E(s.label)+'</span><span class="gc-when">'+E(etWhen(g.date))+(g.bc&&g.bc.length?' · '+E(g.bc.join(', ')):'')+'</span></div>'+
  '<div class="gc-chips">'+summaryChips(g)+'</div><div class="gc-more"><span class="a">Tap for trenches, injuries, weather, lines and props ▾</span><span class="b">Hide details ▴</span></div></summary>'+
  '<div class="gc-body">'+(open?body(g):'')+'</div></details>'}

function tabLines(g){var L=lines(g),lt=lineTxt(L),mh=marketHomeMargin(g,L);var diff=(L.ours&&mh!=null)?L.ours.home-mh:null;
 var h='<div class="gc-kv"><div>Market spread<b>'+E(g.line||'—')+'</b></div><div>Our line (Power Index)<b>'+E(lt.o)+'</b></div>'+
  '<div>Difference<b>'+(diff==null?'—':(Math.abs(diff)<0.05?'Even':(diff>0?E(g.home.abbr):E(g.away.abbr))+' by '+Math.abs(diff).toFixed(1)))+'</b></div><div>Market total<b>'+(g.total!=null?E(g.total):'—')+'</b></div></div>';
 if(L.tg){var t=L.tg;h+='<p class="sm mut" style="margin:8px 0 0">Our line: Power Index margin for '+E(g.home.abbr)+' '+(t.home_margin>0?'+':'')+(+t.home_margin).toFixed(1)+', including '+(t.neutral?'a neutral site':'home field +'+t.home_edge)+(t.rest_adj?', rest '+(t.rest_adj>0?'+':'−')+Math.abs(t.rest_adj).toFixed(1):'')+'. '+E(g.away.abbr)+' #'+E(t.away_rank)+' vs '+E(g.home.abbr)+' #'+E(t.home_rank)+'.</p>'}
 var r=rowsFor(g).filter(function(x){return x.gs})[0];if(r&&r.gs){h+='<p class="sm mut" style="margin:6px 0 0">Implied team totals: '+E(g.away.abbr)+' '+E(r.gs.itt)+' · '+E(g.home.abbr)+' '+E(r.gs.oitt)+(r.gs.ml!=null?' · moneyline '+E(g.away.abbr)+' '+(r.gs.ml>0?'+':'')+E(r.gs.ml):'')+'</p>'}
 if(g.odds_src)h+='<p class="sm mut" style="margin:6px 0 0">Market line source: '+E(g.odds_src)+'.</p>';
 return h}
function tabWx(g){var w=wxFor(g);if(!w)return '<p class="sm mut">Weather not available yet for this game.</p>';
 var wt=w.wx_total||{};
 var h='<div class="gc-kv"><div>Conditions<b>'+E(w.dome?'Dome':'Outdoors')+'</b></div><div>Temperature<b>'+(w.temp!=null?Math.round(w.temp)+'°F':'—')+'</b></div><div>Wind<b>'+(w.wind!=null?Math.round(w.wind)+' mph':'—')+'</b></div><div>Gusts<b>'+(w.gust!=null?Math.round(w.gust)+' mph':'—')+'</b></div>'+
  '<div>Precipitation<b>'+E(w.precip_type&&w.precip_type!=='none'?w.precip_type:'none')+(w.pop!=null?' · '+Math.round(w.pop)+'%':'')+'</b></div>'+
  '<div>Weather-adjusted total<b>'+(wt.weather_total!=null?E(wt.weather_total):'—')+'</b></div></div>';
 h+='<p class="sm mut" style="margin:8px 0 0">Market total '+(wt.market_total!=null?E(wt.market_total):E(g.total!=null?g.total:'—'))+(wt.weather_adj!=null?' · weather adjustment '+(wt.weather_adj>0?'+':'')+E(wt.weather_adj):'')+(wt.lean&&wt.lean!=='None'?' · lean '+E(wt.lean):'')+'.</p>';
 if(wt.notes&&wt.notes.length)h+='<ul>'+wt.notes.map(function(n){return '<li>'+E(n)+'</li>'}).join('')+'</ul>';
 return h}
function tabInj(g){return '<div class="gc-grid">'+[g.away.abbr,g.home.abbr].map(function(t){var L=injList(t),C=cascade(t);
  var h='<div class="gc-box"><b><span data-nflteam="'+E(t)+'">'+E(t)+'</span> injuries</b>';
  if(!L.length)h+='<div class="sm mut">No players listed on the injury report.</div>';
  else h+='<ul>'+L.slice(0,10).map(function(p){return '<li>'+pname(p.name,t,p.id)+' <span class="mut sm">'+E(p.pos||'')+'</span> <span class="gc-st '+stCls(p.status)+'">'+E(p.status)+'</span>'+(p.snap!=null?' <span class="mut sm">'+E(p.snap)+'% snaps</span>':'')+'</li>'}).join('')+(L.length>10?'<li class="mut sm">+'+(L.length-10)+' more</li>':'')+'</ul>';
  if(C&&C.top){var c=C.top,af=(c.affected||[]).slice(0,3);
   h+='<div class="sm" style="margin-top:6px"><b>Who gains usage:</b> '+pname(c.player,t)+' ('+E(c.status)+') → '+(af.length?af.map(function(x){var bits=[];if(x.d_tg)bits.push((x.d_tg>0?'+':'')+x.d_tg+' tgt');if(x.d_ca)bits.push((x.d_ca>0?'+':'')+x.d_ca+' car');return pname(x.player,t)+' <span class="mut">'+E(x.pos||'')+(bits.length?' '+bits.join(', ')+'/g':'')+'</span>'}).join('; '):'no teammate shift listed')+'</div>'}
  if(C&&C.more&&C.more.length)h+='<div class="sm mut" style="margin-top:4px">Also out: '+C.more.map(E).join(', ')+'</div>';
  return h+'</div>'}).join('')+'</div>'}
function tabProps(g){var R=rowsFor(g);if(!R.length)return '<p class="sm mut">No props listed for this game yet.</p>';
 var teams=[g.away.abbr,g.home.abbr];var h='';
 teams.forEach(function(t){var L=R.filter(function(r){return r.team===t}).sort(function(a,b){return (b.prob||0)-(a.prob||0)}).slice(0,8);
  h+='<h4>'+E(t)+' props · highest model chance</h4><div class="wrap"><table><tr><th>Player</th><th>Market</th><th>Line</th><th>Our chance</th><th>Price</th></tr>'+L.map(function(r){return '<tr><td>'+pname(r.name,t,r.aid)+' <span class="mut">'+E(r.pos)+'</span>'+(r.inj&&r.inj.st?' <span class="gc-st '+stCls(r.inj.st)+'">'+E(r.inj.st)+'</span>':'')+'</td><td>'+E(r.market)+'</td><td>'+(r.market==='Anytime TD'?'Yes':E(r.line))+'</td><td>'+(r.prob!=null?Math.round(r.prob*1000)/10+'%':'—')+'</td><td>'+(r.best!=null?E(price(r.best))+(r.bbook?' <span class="mut">'+E(r.bbook)+'</span>':''):'<span class="gc-np">No price</span>')+'</td></tr>'}).join('')+'</table></div>'});
 var priced=R.filter(function(r){return r.best!=null}).length;
 h+='<p class="sm mut" style="margin:8px 0 0">'+(priced?priced+' of '+R.length+' props have a posted price.':'No price is posted for these props right now, so no edge is shown.')+' <a href="props.html">Open By Player →</a></p>';
 return h}
var TABS=[['overview','Overview'],['trench','Trenches'],['inj','Injuries'],['wx','Weather'],['lines','Lines'],['props','Props']];
function body(g){var k=g.away.abbr+'@'+g.home.abbr,t=st.tab[k]||'overview',a=g.away.abbr,h=g.home.abbr,c='';
 if(t==='overview')c=tabLines(g)+'<h4>Weather</h4>'+tabWx(g)+'<h4>Trenches</h4><div class="gc-grid">'+edges(a,h)+edges(h,a)+'</div><h4>Injuries and who gains usage</h4>'+tabInj(g);
 else if(t==='trench')c='<div class="gc-grid">'+edges(a,h)+edges(h,a)+'</div>';
 else if(t==='inj')c=tabInj(g);else if(t==='wx')c=tabWx(g);else if(t==='lines')c=tabLines(g);else if(t==='props')c=tabProps(g);
 return '<div class="gc-tabs" role="tablist">'+TABS.map(function(x){return '<button type="button" class="gc-tab'+(x[0]===t?' on':'')+'" role="tab" aria-selected="'+(x[0]===t)+'" data-tab="'+x[0]+'" data-k="'+E(k)+'">'+x[1]+'</button>'}).join('')+'</div>'+c+
  '<div class="gc-links"><a href="matchup.html#g='+E(k)+'">Full matchup breakdown →</a><a href="h2h.html#g='+E(a+'-'+h)+'">Head-to-Head →</a><a href="lines.html">Lines &amp; injuries →</a></div>'}

function render(){if(!root||!D)return;var G=games();if(!st.day)st.day=defaultDay(G);
 var days=[['sat','Sat'],['sun','Sun'],['mon','Mon'],['all','All']];
 var cnt=function(k){return k==='all'?G.length:G.filter(function(g){return dayKey(g)===k}).length};
 var list=G.filter(function(g){return st.day==='all'||dayKey(g)===st.day});
 var other=G.filter(function(g){return dayKey(g)==='other'});
 root.innerHTML='<div id="gc"><div class="gc-head"><h2>Game Center</h2><span class="gc-sub">Week '+E(D.nfl.week||'')+' · every game on one card: status, trenches, injuries and who gains usage, weather, our line vs market, and props. Tap a game to open it.</span></div>'+
  '<div class="gc-days" role="tablist" aria-label="Game day">'+days.map(function(d){return '<button type="button" class="gc-pill'+(st.day===d[0]?' on':'')+'" role="tab" aria-selected="'+(st.day===d[0])+'" data-day="'+d[0]+'">'+d[1]+'<small>'+cnt(d[0])+'</small></button>'}).join('')+'</div>'+
  '<div class="gc-list">'+(list.length?list.map(card).join(''):'<div class="gc-box">No games on this day.</div>')+'</div>'+
  (st.day!=='all'&&other.length?'<p class="sm mut" style="margin-top:10px">'+other.length+' game'+(other.length>1?'s':'')+' on other days ('+other.map(function(g){return E(etDow(g.date)+' '+g.away.abbr+' @ '+g.home.abbr)+(status(g).k==='final'?' · Final':'')}).join(', ')+') shown under All.</p>':'')+
  '</div>'}
function show(){ensure();var on=isGC();document.body.classList.toggle('gc-on',on);root.hidden=!on;if(!on)return;
 document.title='Game Center · NFL Hub · Sports Labs';
 if(!D)root.innerHTML='<div id="gc"><p class="mut">Loading Game Center…</p></div>';
 gcLoad().then(function(){if(isGC()){render();scrollTo(0,0)}}).catch(function(){root.innerHTML='<div id="gc"><p class="mut">Game Center could not load right now. Other Hub views are unchanged.</p></div>'})}
document.addEventListener('click',function(e){var t=e.target;if(!root||!root.contains(t))return;
 var p=t.closest('.gc-pill');if(p){st.day=p.dataset.day;render();return}
 var b=t.closest('.gc-tab');if(b){st.tab[b.dataset.k]=b.dataset.tab;var d=b.closest('.gc-game');var g=games().filter(function(x){return x.away.abbr+'@'+x.home.abbr===b.dataset.k})[0];if(d&&g)d.querySelector('.gc-body').innerHTML=body(g);return}
 var tm=t.closest('[data-nflteam]');if(tm&&window.NFLTeam){e.preventDefault();NFLTeam(tm.getAttribute('data-nflteam'))}},false);
document.addEventListener('toggle',function(e){var d=e.target;if(!root||!d.classList||!d.classList.contains('gc-game'))return;var k=d.dataset.k;st.open[k]=d.open;if(d.open&&!d.querySelector('.gc-body').innerHTML){var g=games().filter(function(x){return x.away.abbr+'@'+x.home.abbr===k})[0];if(g)d.querySelector('.gc-body').innerHTML=body(g)}},true);
addEventListener('hashchange',show);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show);else show();
})();
