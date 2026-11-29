export default {
  apiVersion: 1, root: "output", props: {}, events: {},
  create(context) {
    const root=document.createElement("section"); root.className="checker-component";
    const area=document.createElement("div"); area.className="input-area";
    const input=document.createElement("textarea"); input.rows=7; input.maxLength=100000;
    input.placeholder="Вставьте URL, каждый с новой строки";
    const button=document.createElement("button"); button.type="button"; button.textContent="Проверить ссылки";
    area.append(input,button);
    const progress=document.createElement("div"); progress.className="progress";
    const bar=document.createElement("div"); bar.className="progress-bar"; progress.append(bar);
    const stats=document.createElement("p"); stats.className="stats"; stats.textContent="Введите URL для проверки";
    const results=document.createElement("div"); results.className="results";
    root.append(area,progress,stats,results);
    let controller=new AbortController();
    const update=(s)=>{stats.textContent="Всего: "+s.total+" | Доступно: "+s.good+" | Недоступно: "+s.bad+" | Не подтверждено: "+s.unknown+" | Осталось: "+(s.total-s.done);bar.style.width=(s.total?s.done/s.total*100:0)+"%";};
    const check=async(raw,row,s)=>{
      let url;
      try{url=new URL(raw);if(!["http:","https:"].includes(url.protocol)||url.username||url.password)throw Error("bad url");}
      catch{s.bad++;s.done++;row.status.textContent="Некорректный URL";update(s);return;}
      row.link.href=url.href;
      try{
        const res=await fetch(url.href,{method:"HEAD",mode:"cors",credentials:"omit",cache:"no-store",redirect:"follow",signal:controller.signal});
        row.status.textContent=res.ok?"OK · "+res.status:"HTTP "+res.status;
        if(res.ok)s.good++;else s.bad++;
      }catch{if(controller.signal.aborted)return;row.status.textContent="CORS / сеть: статус не подтверждён";s.unknown++;}
      s.done++;row.root.classList.toggle("good",row.status.textContent.startsWith("OK"));row.root.classList.toggle("bad",row.status.textContent.startsWith("HTTP"));update(s);
    };
    button.addEventListener("click",async()=>{
      controller.abort();controller=new AbortController();results.replaceChildren();
      const items=input.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      if(!items.length){stats.textContent="Введите хотя бы один HTTP(S) URL";return;}
      if(items.length>100){stats.textContent="Лимит одной проверки — 100 ссылок";return;}
      button.disabled=true;const s={total:items.length,done:0,good:0,bad:0,unknown:0};update(s);
      const rows=items.map(raw=>{const row={root:document.createElement("div"),link:document.createElement("a"),status:document.createElement("span")};row.root.className="link-item loading";row.link.textContent=raw;row.link.target="_blank";row.link.rel="noopener noreferrer";row.status.className="status loading";row.status.textContent="Проверка…";row.root.append(row.link,row.status);results.append(row.root);return{raw,row};});
      let cursor=0;const worker=async()=>{while(cursor<rows.length&&!controller.signal.aborted){const x=rows[cursor++];await check(x.raw,x.row,s);}};
      try{await Promise.all(Array.from({length:Math.min(4,rows.length)},worker));}finally{button.disabled=false;}
    },{signal:context.signal});
    context.onCleanup(()=>controller.abort());
    return{root,destroy(){controller.abort();}};
  }
};
