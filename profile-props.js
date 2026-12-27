/* NFL Hub player profile: every available prop as dark pill toggles + link to the player's current matchup breakdown.
   Additive, display only. Reads the profile's own data/v2.json rows plus the Bet Lab NFL props board
   (https://betlab.sportslabshq.com/data/props_nfl.json, CORS open) and data/nfl.json for the game key.
   Does not change any published row, line, price, grade or projection. */
(function(){
"use strict";
if(window.__slpp)return;window.__slpp=1;
var PROPS_URL="https://betlab.sportslabshq.com/data/props_nfl.json";
var PROPS=null,PROPS_P=null,GAMES=null,GAMES_P=null,V2=null,V2_P=null;
var CUR=null;          /* player id of the open profile */
var EXTRA=null;        /* market of an extra (non-v2) prop currently shown, or null */
var PLAYERS={};        /* cached data/players/<id>.json */

function E(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function J(u){return fetch(u).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()})}
function loadProps(){if(PROPS_P)return PROPS_P;PROPS_P=J(PROPS_URL).then(function(d){PROPS=Array.isArray(d)?d:(d&&Array.isArray(d.rows)?d.rows:[]);schedule()}).catch(function(){PROPS=[]});return PROPS_P}
function loadGames(){if(GAMES_P)return GAMES_P;GAMES_P=J("data/nfl.json?v="+Math.floor(Date.now()/6e5)).then(function(d){GAMES=(d&&d.games)||[];schedule()}).catch(function(){GAMES=[]});return GAMES_P}
function loadV2(){if(V2_P)return V2_P;V2_P=J("data/v2.json").then(function(d){V2=d;schedule()}).catch(function(){V2={rows:[]}});return V2_P}
function loadPlayer(id){if(PLAYERS[id])return Promise.resolve(PLAYERS[id]);return J("data/players/"+id+".json?v="+Math.floor(Date.now()/6e5)).then(function(p){PLAYERS[id]=p;return p}).catch(function(){return null})}

var css=document.createElement("style");css.id="slpp-css";
css.textContent=
".slpp{padding:10px 16px 4px;border-bottom:1px solid var(--line,#232b3b)}"+
"#nfpd .slpp{padding:12px 0 4px;border-bottom:0}"+
".slpp-hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}"+
".slpp-lbl{font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--mut,#8b97b0);text-transform:uppercase}"+
".slpp-mu{margin-left:auto;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:999px;background:#13203a;border:1px solid #2b4a7a;color:#cfe3ff!important;font-size:13px;font-weight:700;text-decoration:none!important;white-space:nowrap}"+
".slpp-mu:hover,.slpp-mu:focus-visible{border-color:#38d0f0;color:#fff!important;outline:none}"+
".slpp-pills{display:flex;gap:8px;flex-wrap:wrap;padding-bottom:6px}"+
".slpp-pill{appearance:none;-webkit-appearance:none;min-height:44px;padding:8px 14px;border-radius:999px;background:#13203a;border:1px solid #24344f;color:#c9d3e6;font:700 12.5px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;white-space:nowrap;touch-action:manipulation}"+
".slpp-pill small{display:block;font-size:10.5px;font-weight:600;color:#8592ad;margin-top:2px}"+
".slpp-pill:hover{border-color:#38d0f0;color:#eef2fa}"+
".slpp-pill:focus-visible{outline:2px solid #38d0f0;outline-offset:2px}"+
".slpp-pill.on{background:#123a4a;border-color:#38d0f0;color:#fff}"+
".slpp-pill.on small{color:#9fe6f7}"+
".slpp-pill.xtra{border-style:dashed}"+
".slpp-pill.xtra.on{border-style:solid}"+
"select#v2mk.slpp-native{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important}"+
".slpp-detail{background:#0e172b;border:1px solid #1e2c4a;border-radius:14px;padding:12px 14px;margin:0 0 12px;color:#eef2fa}"+
".slpp-detail h3{margin:0 0 8px;font-size:15px}"+
".slpp-kv{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px}"+
".slpp-kv div{background:#13203a;border-radius:10px;padding:8px 10px;font-size:11px;color:#8592ad}"+
".slpp-kv b{display:block;font-size:16px;color:#eef2fa;margin-top:2px}"+
".slpp-note{font-size:11.5px;color:#8592ad;margin:8px 0 0}"+
".slpp-tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;background:#3a0f18;color:#ff8a98;margin-left:6px}"+
"@media(max-width:520px){.slpp-pills{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.slpp-pills::-webkit-scrollbar{display:none}.slpp-mu{margin-left:0}}";
document.head.appendChild(css);

/* ---------- data helpers ---------- */
function propsFor(id){return (PROPS||[]).filter(function(r){return String(r.aid)===String(id)})}
function v2For(id){return ((V2&&V2.rows)||[]).filter(function(r){return String(r.aid)===String(id)})}
function isYesNo(m){return /^(Anytime TD|First TD|2\+ TDs|Passing TDs \d\+)$/i.test(m||"")}
function lineTxt(m,l){if(l==null||l==="")return"";return isYesNo(m)?"":"o"+l}
function pct(x){return x==null||isNaN(+x)?"—":(100*+x).toFixed(1)+"%"}
function hitTxt(a){if(!Array.isArray(a)||a[1]==null)return"—";return a[0]+"/"+a[1]+(a[1]?" ("+Math.round(100*a[0]/a[1])+"%)":"")}
function am(a){return a==null?"":(a>0?"+":"")+a}

function gameKey(team,time){
  if(!GAMES||!team)return null;
  var t=time?Date.parse(time):NaN,best=null,bd=Infinity,now=Date.now();
  GAMES.forEach(function(g){
    if(!g||!g.home||!g.away)return;
    if(g.home.abbr!==team&&g.away.abbr!==team)return;
    var gt=Date.parse(g.date),d;
    if(isFinite(t)&&isFinite(gt))d=Math.abs(gt-t);else d=isFinite(gt)?Math.abs(gt-now)+ (gt<now-6*36e5?1e12:0):1e15;
    if(d<bd){bd=d;best=g}
  });
  return best?best.away.abbr+"@"+best.home.abbr:null;
}

/* Ordered prop list: v2 markets first (same order as the existing selector), then extra board props. */
function propList(id,sel){
  var out=[],seen={};
  if(sel){[].forEach.call(sel.options,function(o){var m=o.text;if(!seen[m]){seen[m]=1;var v=v2For(id).filter(function(r){return r.market===m})[0];out.push({market:m,line:v?v.line:null,src:"v2"})}})}
  else v2For(id).forEach(function(r){if(!seen[r.market]){seen[r.market]=1;out.push({market:r.market,line:r.line,src:"v2"})}});
  propsFor(id).forEach(function(r){
    if(seen[r.market]){out.forEach(function(o){if(o.market===r.market&&o.src==="v2")o.board=r});return}
    seen[r.market]=1;out.push({market:r.market,line:r.line,src:"board",board:r});
  });
  return out;
}

function teamOf(id){
  var v=v2For(id)[0];if(v&&v.team)return {team:v.team,time:v.time};
  var p=propsFor(id)[0];if(p&&p.team)return {team:p.team,time:p.time};
  var pl=PLAYERS[id];if(pl&&pl.team)return {team:pl.team,time:pl.next&&pl.next.date};
  return null;
}

/* ---------- rendering ---------- */
function matchupLink(id){
  var t=teamOf(id);if(!t)return"";
  var k=gameKey(t.team,t.time);if(!k)return"";
  var label=k.replace("@"," @ ");
  return '<a class="slpp-mu" data-slpp-mu="'+E(k)+'" href="matchup.html#g='+E(k)+'" title="Open the '+E(label)+' matchup breakdown">Matchup breakdown: '+E(label)+' →</a>';
}

function bar(id,sel,classic){
  var list=propList(id,sel);
  var curMk=null;
  if(EXTRA)curMk=EXTRA;else if(sel)curMk=sel.value;
  var h='<div class="slpp" data-slpp-for="'+E(id)+'"><div class="slpp-hd"><span class="slpp-lbl">'+(list.length?"Available props ("+list.length+")":"Available props")+'</span>'+matchupLink(id)+'</div>';
  if(list.length){
    h+='<div class="slpp-pills" role="tablist" aria-label="Player props">'+list.map(function(o){
      var on=o.market===curMk;
      return '<button type="button" role="tab" class="slpp-pill'+(on?" on":"")+(o.src==="board"?" xtra":"")+'" aria-selected="'+(on?"true":"false")+'" data-slpp-mk="'+E(o.market)+'" data-slpp-src="'+o.src+'">'+E(o.market)+(lineTxt(o.market,o.line)?'<small>'+E(lineTxt(o.market,o.line))+'</small>':(isYesNo(o.market)?'<small>Yes</small>':''))+'</button>';
    }).join("")+'</div>';
  }else if(PROPS===null){
    h+='<div class="slpp-note">Loading props…</div>';
  }else{
    h+='<div class="slpp-note">No priced props for this player this week.</div>';
  }
  h+='</div>';
  return h;
}

function detail(id,mk){
  var r=propsFor(id).filter(function(x){return x.market===mk})[0];
  if(!r)return"";
  var x=r.x||{},wx=r.wx_adj||{};
  var chance=wx.applied&&wx.p_over_wx!=null?wx.p_over_wx:(wx.p_over!=null?wx.p_over:null);
  if(chance==null){var tx=(r.execution_thesis&&r.execution_thesis.target_execution)||"";var cm=/model chance\s+([\d.]+)%/i.exec(tx);if(cm)chance=+cm[1]/100}
  var d=r.dvp||{};
  var tag=r.status_tag?'<span class="slpp-tag">'+E(r.status_tag)+'</span>':"";
  var h='<div class="slpp-detail" data-slpp-detail="'+E(mk)+'"><h3>'+E(r.market)+(lineTxt(r.market,r.line)?" "+E(lineTxt(r.market,r.line)):"")+tag+'</h3><div class="slpp-kv">';
  h+='<div>Line<b>'+(isYesNo(r.market)?"Yes":E(r.line))+'</b></div>';
  h+='<div>Model chance<b>'+pct(chance)+'</b></div>';
  if(x.l10)h+='<div>L10 hit rate<b>'+hitTxt(x.l10)+'</b></div>';
  if(x.szn)h+='<div>Season hit rate<b>'+hitTxt(x.szn)+'</b></div>';
  if(x.l10&&x.l10[2]!=null)h+='<div>L10 average<b>'+(+x.l10[2]).toFixed(isYesNo(r.market)?2:1)+'</b></div>';
  if(x.szn&&x.szn[2]!=null)h+='<div>Season average<b>'+(+x.szn[2]).toFixed(isYesNo(r.market)?2:1)+'</b></div>';
  if(d.r)h+='<div>'+E(r.oa||"Opp")+' rank vs '+E(r.pos||"")+'<b>'+E(d.r)+' of '+E(d.of||32)+'</b></div>';
  h+='</div>';
  if(Array.isArray(r.ladder)&&r.ladder.length&&!isYesNo(r.market)){
    h+='<div class="slpp-note">Alternate lines: '+r.ladder.map(function(l){return E(l[0])+(l[3]!=null?" ("+pct(l[3])+")":"")}).join(" · ")+'</div>';
  }
  h+='<p class="slpp-note">From this week\'s NFL props board. Rank 1 allows the least, 32 the most.</p></div>';
  return h;
}

/* classic profile: per-prop game log from the player's own game log where the stat is logged */
var STAT={
 "Passing Yards":function(g){return g.passing_yards},"Pass Completions":function(g){return g.completions},"Passing Attempts":function(g){return g.attempts},
 "Passing Touchdowns":function(g){return g.passing_tds},"Passing Interceptions":function(g){return g.interceptions!=null?g.interceptions:g.passing_interceptions},
 "Passing Plus Rushing Yards":function(g){return g.passing_yards==null||g.rushing_yards==null?null:+g.passing_yards+ +g.rushing_yards},
 "Rushing Yards":function(g){return g.rushing_yards},"Carries":function(g){return g.carries},"Receiving Yards":function(g){return g.receiving_yards},"Receptions":function(g){return g.receptions},
 "Rushing Plus Receiving Yards":function(g){return g.rushing_yards==null&&g.receiving_yards==null?null:(+g.rushing_yards||0)+(+g.receiving_yards||0)},
 "Anytime TD":function(g){var a=g.rushing_tds,b=g.receiving_tds;return a==null&&b==null?null:((+a||0)+(+b||0)>0?1:0)},
 "2+ TDs":function(g){var a=g.rushing_tds,b=g.receiving_tds;return a==null&&b==null?null:((+a||0)+(+b||0)>=2?1:0)},
 "Tackles":function(g){return g.def_tackles_solo},"Assists":function(g){return g.def_tackle_assists},
 "Tackles Plus Assists":function(g){return g.def_tackles_solo==null&&g.def_tackle_assists==null?null:(+g.def_tackles_solo||0)+(+g.def_tackle_assists||0)},
 "Sacks":function(g){return g.def_sacks}
};
function classicDetail(id,mk){
  var base=detail(id,mk),p=PLAYERS[id],f=STAT[mk];
  if(!p||!f||!p.log)return base;
  var r=propsFor(id).filter(function(x){return x.market===mk})[0];if(!r)return base;
  var L=p.log.filter(function(g){return f(g)!=null}).slice(0,10);
  if(!L.length)return base;
  var yn=isYesNo(mk);
  var h='<h3 style="margin-top:12px;font-size:13px">Game log · '+E(mk)+'</h3><div class="tw"><table><tr><th>Wk</th><th>Opp</th><th>'+E(mk)+'</th><th>vs line</th></tr>'+L.map(function(g){
    var v=+f(g),hit=yn?v>=1:v>r.line;
    return '<tr><td>'+(g.s!=p.season?"'"+String(g.s).slice(2)+" ":"")+E(g.w)+'</td><td>'+(g.home?"vs ":"@ ")+E(g.o)+'</td><td>'+v+'</td><td class="'+(hit?"up":"dn")+'">'+(hit?"Over":"Under")+'</td></tr>'}).join("")+'</table></div>';
  return base.replace(/<\/div>$/,h+'</div>');
}

/* ---------- v2 sheet ---------- */
function enhanceV2(){
  var sh=document.querySelector("#v2s .sh");if(!sh)return;
  var id=CUR;if(!id){var m=/#player=(\d+)/.exec(location.hash);if(m)id=m[1]}
  if(!id)return;
  var sel=sh.querySelector("#v2mk");
  var sig=[id,EXTRA||"",sel?sel.value:"",sel?sel.options.length:0,(PROPS||[]).length,GAMES?GAMES.length:-1,v2For(id).length].join("|");
  var ex=sh.querySelector(".slpp");
  if(ex&&ex.getAttribute("data-slpp-sig")===sig&&(!EXTRA||sh.querySelector(".slpp-detail")))return;
  if(ex)ex.remove();
  var old=sh.querySelector(".slpp-detail");if(old)old.remove();
  var tmp=document.createElement("div");tmp.innerHTML=bar(id,sel,false);
  var box=tmp.firstChild;box.setAttribute("data-slpp-sig",sig);
  if(sel){
    sel.classList.add("slpp-native");sel.setAttribute("tabindex","-1");sel.setAttribute("aria-hidden","true");
    var row=sel.parentNode;row.parentNode.insertBefore(box,row.nextSibling);
    /* keep the label row but drop its now-empty right side spacing */
  }else{
    var hero=sh.querySelector(".hero");
    if(hero&&hero.nextSibling)sh.insertBefore(box,hero.nextSibling);else sh.appendChild(box);
  }
  /* While an extra board prop is shown, hide the previous v2 prop's headline so two props are not named at once. */
  var tabs=sh.querySelector(".tabs"),summ=tabs&&tabs.previousElementSibling;
  if(summ&&!summ.classList.contains("strip")&&!summ.classList.contains("slpp")&&summ.querySelector("b"))summ.style.display=EXTRA?"none":"";
  if(EXTRA){
    var sb=sh.querySelector(".sbody");
    if(sb){var d=document.createElement("div");d.innerHTML=detail(id,EXTRA);if(d.firstChild)sb.insertBefore(d.firstChild,sb.firstChild)}
  }
  wire(box,sh,sel,id,false);
}

/* Matchup link: close the profile first so the breakdown is visible (same page or next page). */
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("a.slpp-mu");if(!a)return;
  var x=document.querySelector("#v2s .x2")||document.querySelector("#nfpx");
  var href=a.getAttribute("href"),here=(location.pathname.split("/").pop()||"index.html")==="matchup.html";
  if(here){e.preventDefault();if(x)x.click();location.hash=href.slice(href.indexOf("#"));window.dispatchEvent(new HashChangeEvent("hashchange"))}
  else if(x){x.click()}
},true);

/* ---------- classic sheet ---------- */
function enhanceClassic(){
  var d=document.getElementById("nfpd");if(!d||!d.querySelector(".hd"))return;
  var m=/#player=(\d+)/.exec(location.hash),id=m?m[1]:CUR;if(!id)return;
  if(!PLAYERS[id]){loadPlayer(id).then(function(){schedule()})}
  var sig=[id,EXTRA||"",(PROPS||[]).length,GAMES?GAMES.length:-1,PLAYERS[id]?1:0].join("|");
  var ex=d.querySelector(".slpp");
  if(ex&&ex.getAttribute("data-slpp-sig")===sig)return;
  if(ex)ex.remove();
  var od=d.querySelector(".slpp-detail");if(od)od.remove();
  var tmp=document.createElement("div");tmp.innerHTML=bar(id,null,true);
  var box=tmp.firstChild;box.setAttribute("data-slpp-sig",sig);
  var hd=d.querySelector(".hd");hd.parentNode.insertBefore(box,hd.nextSibling);
  if(EXTRA){var t=document.createElement("div");t.innerHTML=classicDetail(id,EXTRA);if(t.firstChild)box.parentNode.insertBefore(t.firstChild,box.nextSibling)}
  else{
    /* default: open on the first prop so the profile is never stuck with no prop shown */
    var first=propList(id,null)[0];
    if(first&&first.src==="board"&&!box.getAttribute("data-slpp-auto")){EXTRA=first.market;box.removeAttribute("data-slpp-sig");schedule()}
  }
  wire(box,d,null,id,true);
}

function wire(box,host,sel,id,classic){
  box.querySelectorAll(".slpp-pill").forEach(function(b){
    b.onclick=function(e){
      e.preventDefault();e.stopPropagation();
      var mk=b.getAttribute("data-slpp-mk"),src=b.getAttribute("data-slpp-src");
      var scroller=host.scrollTop;
      if(src==="v2"&&sel){
        EXTRA=null;
        if(sel.value!==mk){sel.value=mk;sel.dispatchEvent(new Event("change"))}
        else{var dd=host.querySelector(".slpp-detail");if(dd)dd.remove()}
      }else{
        EXTRA=mk;
      }
      box.removeAttribute("data-slpp-sig");
      enhance();
      host.scrollTop=scroller;
    };
  });
}

function enhance(){try{enhanceV2();enhanceClassic()}catch(e){if(window.console)console.warn("profile props",e)}}
var T=null;function schedule(){if(T)return;T=setTimeout(function(){T=null;enhance()},30)}

/* track which player is open */
function wrapOpen(){
  if(window.NFLV2&&typeof NFLV2.open==="function"&&!NFLV2.open.__slpp){
    var o=NFLV2.open;var w=function(a){CUR=String(a);EXTRA=null;var r=o.apply(this,arguments);schedule();return r};
    for(var k in o)w[k]=o[k];w.__slpp=1;NFLV2.open=w;
  }
  if(window.NFLProfile&&!NFLProfile.__slpp){
    var o2=window.NFLProfile;var w2=function(a){CUR=String(a);EXTRA=null;var r=o2.apply(this,arguments);schedule();return r};
    for(var k2 in o2)w2[k2]=o2[k2];w2.__slpp=1;window.NFLProfile=w2;
  }
}
wrapOpen();
document.addEventListener("click",function(e){
  var el=e.target.closest&&e.target.closest("[data-nfp],[data-aid]");
  if(el&&!e.target.closest(".slpp")){var id=el.getAttribute("data-nfp")||el.getAttribute("data-aid");if(id&&/^\d+$/.test(id)){CUR=id}}
},true);
new MutationObserver(function(){wrapOpen();schedule()}).observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener("hashchange",schedule);
loadProps();loadGames();loadV2();
var hm=/#player=(\d+)/.exec(location.hash);if(hm)CUR=hm[1];
})();
