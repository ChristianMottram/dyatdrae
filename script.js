// Market Mayhem — client-side paper trading only. All assets and prices are fictional.
const START_CASH = 10000;
const assets = [
  {symbol:"APX",name:"Apex Technologies",price:142.80,vol:.018},
  {symbol:"NOVA",name:"Nova Energy",price:68.35,vol:.024},
  {symbol:"BLVD",name:"Boulevard Retail",price:31.20,vol:.015},
  {symbol:"ORBT",name:"Orbit Robotics",price:219.40,vol:.029},
  {symbol:"MNTN",name:"Mountain Cloud",price:87.65,vol:.021},
  {symbol:"VYBE",name:"Vybe Media",price:49.90,vol:.032}
];
let cash=START_CASH, realized=0, selected="APX", side="buy", prices={}, holdings={}, history=[], candles={}, initialPrices={};
assets.forEach(a=>{prices[a.symbol]=a.price;initialPrices[a.symbol]=a.price;candles[a.symbol]=Array.from({length:48},()=>a.price*(1+(Math.random()-.5)*.018));});
const $=id=>document.getElementById(id);
const money=n=>n.toLocaleString("en-AU",{style:"currency",currency:"USD"});
const pct=n=>(n>=0?"+":"")+n.toFixed(2)+"%";
const cls=n=>n>=0?"positive":"negative";
function equity(){return cash+Object.entries(holdings).reduce((sum,[s,h])=>sum+h.qty*prices[s],0)}
function positionValue(s){return (holdings[s]?.qty||0)*prices[s]}
function totalUnrealized(){return Object.entries(holdings).reduce((sum,[s,h])=>sum+h.qty*(prices[s]-h.avg),0)}
function populate(){ $("assetSelect").innerHTML=assets.map(a=>`<option value="${a.symbol}">${a.symbol} — ${a.name}</option>`).join("");}
function renderSummary(){
 const eq=equity(), diff=eq-START_CASH;
 $("equity").textContent=money(eq);$("cash").textContent=money(cash);
 $("equityChange").textContent=`${diff>=0?"+":""}${money(diff)} · ${pct(diff/START_CASH*100)}`;$("equityChange").className=cls(diff);
 $("positionsCount").textContent=Object.values(holdings).filter(h=>h.qty>0).length;
 $("realized").textContent=(realized>=0?"+":"")+money(realized);$("realized").className=cls(realized);
}
function renderAsset(){
 const a=assets.find(x=>x.symbol===selected), move=(prices[selected]/initialPrices[selected]-1)*100;
 $("selectedName").textContent=a.name;$("selectedTicker").textContent=`${a.symbol} · SIMULATED`;
 $("selectedPrice").textContent=money(prices[selected]);$("selectedMove").textContent=pct(move);$("selectedMove").className=cls(move);
 $("ticketPrice").textContent=money(prices[selected]);$("assetSelect").value=selected;
 renderTicket();drawChart();renderWatchlist();
}
function renderTicket(){
 const q=Math.max(1,Math.floor(Number($("quantity").value)||1));$("ticketTotal").textContent=money(q*prices[selected]);
 $("tradeBtn").textContent=(side==="buy"?"Buy ":"Sell ")+selected;$("tradeBtn").className="trade-btn"+(side==="sell"?" sell":"");
 $("orderNote").textContent=side==="buy"?"Orders execute instantly at the current simulated price.":"You can only sell shares already held in your paper portfolio.";
}
function renderPortfolio(){
 const rows=Object.entries(holdings).filter(([s,h])=>h.qty>0).map(([s,h])=>{
 const u=h.qty*(prices[s]-h.avg);return `<tr><td>${s}</td><td>${h.qty}</td><td>${money(h.avg)}</td><td>${money(prices[s])}</td><td class="${cls(u)}">${u>=0?"+":""}${money(u)}</td></tr>`;
 }).join("");
 $("portfolioRows").innerHTML=rows||'<tr><td colspan="5" class="empty">No positions yet. Make your first paper trade.</td></tr>';
}
function renderHistory(){
 $("historyRows").innerHTML=history.length?history.slice().reverse().map(t=>`<tr><td>${t.time}</td><td class="${t.side==="BUY"?"positive":"negative"}">${t.side}</td><td>${t.symbol}</td><td>${t.qty}</td><td>${money(t.price)}</td><td>${money(t.qty*t.price)}</td></tr>`).join(""):'<tr><td colspan="6" class="empty">Your executed trades will appear here.</td></tr>';
}
function renderWatchlist(){
 $("watchlist").innerHTML=assets.map(a=>{let move=(prices[a.symbol]/initialPrices[a.symbol]-1)*100;return `<button class="watch-item ${a.symbol===selected?"selected":""}" data-symbol="${a.symbol}"><span class="watch-left"><b>${a.symbol}</b><small>${a.name}</small></span><span class="watch-right"><b>${money(prices[a.symbol])}</b><small class="${cls(move)}">${pct(move)}</small></span></button>`}).join("");
 document.querySelectorAll(".watch-item").forEach(b=>b.addEventListener("click",()=>select(b.dataset.symbol)));
}
function select(s){selected=s;$("feedback").textContent="";renderAsset();}
function trade(){
 const qty=Math.floor(Number($("quantity").value));
 if(!Number.isFinite(qty)||qty<1){feedback("Enter a whole number of shares.",true);return;}
 const p=prices[selected],h=holdings[selected]||{qty:0,avg:0};
 if(side==="buy"){
  const cost=qty*p;if(cost>cash){feedback("Not enough virtual buying power.",true);return;}
  const newQty=h.qty+qty;h.avg=(h.avg*h.qty+cost)/newQty;h.qty=newQty;holdings[selected]=h;cash-=cost;
 }else{
  if(qty>h.qty){feedback(`You only hold ${h.qty} ${selected} shares.`,true);return;}
  const proceeds=qty*p;realized+=(p-h.avg)*qty;cash+=proceeds;h.qty-=qty;if(!h.qty)delete holdings[selected];else holdings[selected]=h;
 }
 history.push({time:new Date().toLocaleTimeString("en-AU",{hour:"2-digit",minute:"2-digit",second:"2-digit"}),side:side.toUpperCase(),symbol:selected,qty,price:p});
 feedback(`${side==="buy"?"Bought":"Sold"} ${qty} ${selected} at ${money(p)}.`,false);
 renderAll();
}
function feedback(msg,bad){$("feedback").textContent=msg;$("feedback").style.color=bad?"var(--red)":"var(--green)"}
function renderAll(){renderSummary();renderPortfolio();renderHistory();renderAsset();}
function drawChart(){
 const canvas=$("chart"),rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
 canvas.width=Math.max(300,rect.width)*dpr;canvas.height=250*dpr;const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);
 const w=Math.max(300,rect.width),h=250,vals=candles[selected],min=Math.min(...vals)*.985,max=Math.max(...vals)*1.015;
 const y=v=>h-((v-min)/(max-min))*h;ctx.clearRect(0,0,w,h);
 ctx.strokeStyle="#1c2934";ctx.lineWidth=1;for(let i=0;i<5;i++){let yy=i*h/4;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(w,yy);ctx.stroke();}
 const positive=vals[vals.length-1]>=vals[0],color=positive?"#8df5bd":"#ff7f8e";
 const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,positive?"rgba(141,245,189,.18)":"rgba(255,127,142,.18)");grad.addColorStop(1,"rgba(0,0,0,0)");
 ctx.beginPath();vals.forEach((v,i)=>{let x=i*(w/(vals.length-1));i?ctx.lineTo(x,y(v)):ctx.moveTo(x,y(v));});ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
 ctx.beginPath();vals.forEach((v,i)=>{let x=i*(w/(vals.length-1));i?ctx.lineTo(x,y(v)):ctx.moveTo(x,y(v));});ctx.strokeStyle=color;ctx.lineWidth=2.3;ctx.stroke();
 ctx.fillStyle="#778895";ctx.font="10px monospace";ctx.fillText(money(max),5,12);ctx.fillText(money(min),5,h-5);
}
function tick(){
 assets.forEach(a=>{
  const shock=Math.random()<.025?(Math.random()-.5)*.12:0;
  const change=(Math.random()-.5)*a.vol+shock;
  prices[a.symbol]=Math.max(.5,prices[a.symbol]*(1+change));
  const arr=candles[a.symbol];arr.push(prices[a.symbol]);if(arr.length>64)arr.shift();
 });
 const avg=assets.reduce((s,a)=>s+prices[a.symbol]/initialPrices[a.symbol]-1,0)/assets.length;
 $("marketMood").textContent="Market: "+(avg>.006?"bullish":avg<-.006?"bearish":"mixed");
 renderAll();
}
$("assetSelect").addEventListener("change",e=>select(e.target.value));
$("quantity").addEventListener("input",renderTicket);
$("minus").addEventListener("click",()=>{$("quantity").value=Math.max(1,(Number($("quantity").value)||1)-1);renderTicket()});
$("plus").addEventListener("click",()=>{$("quantity").value=Math.max(1,(Number($("quantity").value)||1)+1);renderTicket()});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{side=b.dataset.side;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));renderTicket()}));
$("tradeBtn").addEventListener("click",trade);
$("clearHistory").addEventListener("click",()=>{history=[];renderHistory()});
$("resetBtn").addEventListener("click",()=>{if(!confirm("Reset virtual cash, positions and trade history?"))return;cash=START_CASH;realized=0;holdings={};history=[];assets.forEach(a=>{prices[a.symbol]=initialPrices[a.symbol];candles[a.symbol]=Array.from({length:48},()=>a.price*(1+(Math.random()-.5)*.018));});$("quantity").value=1;feedback("Account reset to $10,000 virtual cash.",false);renderAll()});
window.addEventListener("resize",drawChart);
populate();renderAll();setInterval(tick,2200);
