// Run: ANTHROPIC_API_KEY=.. PRICECHARTING_TOKEN=.. APP_PASSWORD=.. node server.js  (Node 18+)
const http=require('http'),fs=require('fs');
const E=process.env, PC='https://www.pricecharting.com/api';
const PROMPT=`Identify this trading card. Reply with JSON only: {"game":"Pokemon"|"One Piece","name":"English name","set":"set name","code":"printed set code/number e.g. OP01-120 or SVI 198/198","number":"","rarity":"","language":"English"|"Japanese","variant":"alt art, reverse holo etc","notes":"anything uncertain"}. Use "" if unreadable; do not guess.`;
const body=req=>new Promise((ok,no)=>{let d='';req.on('data',c=>{d+=c;if(d.length>8e6){no(Error('Image too large'));req.destroy()}});req.on('end',()=>{try{ok(JSON.parse(d))}catch(e){no(e)}})});
async function json(url,opt){const r=await fetch(url,opt);const t=await r.text();if(!r.ok)throw Error(`${r.status}: ${t.slice(0,200)}`);return JSON.parse(t)}
const routes={
 async recognize({image}){
  const r=await json('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':E.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},
   body:JSON.stringify({model:E.MODEL||'claude-sonnet-5-5',max_tokens:3000,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:image}},{type:'text',text:PROMPT}]}]})});
  const t=r.content.filter(b=>b.type==='text').map(b=>b.text).join('');
  return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));
 },
 async search({q}){
  if(!E.PRICECHARTING_TOKEN)throw Error('No PriceCharting token: enter prices by hand using the links.');
  const r=await json(`${PC}/products?t=${E.PRICECHARTING_TOKEN}&q=${encodeURIComponent(q)}`);
  return (r.products||[]).slice(0,10);
 },
 async price({id}){
  const p=await json(`${PC}/product?t=${E.PRICECHARTING_TOKEN}&id=${encodeURIComponent(id)}`);
  const usd=c=>c?(c/100).toFixed(2):'';
  return {raw:usd(p['loose-price']),psa9:usd(p['graded-price']),psa10:usd(p['manual-only-price']),
   url:'https://www.pricecharting.com/search-products?type=prices&q='+encodeURIComponent(p['product-name']+' '+p['console-name'])};
 },
 async sync({row}){
  if(!E.SHEETS_URL)throw Error('SHEETS_URL is not set');
  const r=await json(E.SHEETS_URL,{method:'POST',body:JSON.stringify({secret:E.SHEETS_SECRET,row})});
  if(!r.ok)throw Error(r.error);return r;
 }
};
http.createServer(async(req,res)=>{
 const send=(s,d,type='application/json')=>{res.writeHead(s,{'content-type':type});res.end(d)};
 try{
  if(req.method==='GET'&&req.url==='/')return send(200,fs.readFileSync(__dirname+'/index.html'),'text/html; charset=utf-8');
  const f=req.method==='POST'&&routes[req.url.slice(5)];
  if(!req.url.startsWith('/api/')||!f)return send(404,'{}');
  if(E.APP_PASSWORD&&req.headers['x-password']!==E.APP_PASSWORD)return send(401,'{"error":"Wrong password"}');
  send(200,JSON.stringify(await f(await body(req))));
 }catch(e){send(500,JSON.stringify({error:e.message}))}
}).listen(E.PORT||3000,()=>console.log('http://localhost:'+(E.PORT||3000)));
