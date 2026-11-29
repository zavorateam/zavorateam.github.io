export default {
 apiVersion:1,root:"output",props:{},events:{},
 create(context){
  const root=document.createElement("section");root.className="favgen-component";
  const sizes=[[16,"favicon-16x16.png"],[32,"favicon-32x32.png"],[48,"favicon-48x48.png"],[180,"apple-touch-icon.png"],[192,"android-chrome-192x192.png"],[512,"android-chrome-512x512.png"]];
  const uploadCard=document.createElement("div");uploadCard.className="quadro";
  const input=document.createElement("input");input.type="file";input.accept="image/png,image/jpeg,image/webp,image/svg+xml";input.hidden=true;
  const choose=document.createElement("button");choose.type="button";choose.className="upload-area";choose.textContent="Выбрать PNG, JPEG, WebP или SVG";choose.addEventListener("click",()=>input.click(),{signal:context.signal});
  const status=document.createElement("p");status.textContent="Максимальный размер файла — 20 МБ";uploadCard.append(input,choose,status);
  const previewCard=document.createElement("div");previewCard.className="quadro";const ph=document.createElement("h2");ph.textContent="Предпросмотр";const preview=document.createElement("div");preview.className="preview";previewCard.append(ph,preview);
  const codeCard=document.createElement("div");codeCard.className="quadro";const ch=document.createElement("h2");ch.textContent="Код для подключения";const html=document.createElement("pre"),manifest=document.createElement("pre");
  const copy=document.createElement("button");copy.type="button";copy.textContent="Копировать HTML";
  const download=document.createElement("button");download.type="button";download.textContent="Скачать все иконки";download.disabled=true;
  codeCard.append(ch,html,copy,manifest,download);root.append(uploadCard,previewCard,codeCard);
  let objectUrls=[],generated=[],generation=0;
  const clear=()=>{for(const u of objectUrls)URL.revokeObjectURL(u);objectUrls=[];preview.replaceChildren();};
  const blobOf=c=>new Promise(resolve=>c.toBlob(resolve,"image/png"));
  async function draw(file){
   if(!file||!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)||file.size>20*1024*1024){status.textContent="Файл должен быть PNG/JPEG/WebP/SVG и не больше 20 МБ";return;}
   const current=++generation;clear();generated=[];download.disabled=true;status.textContent="Обработка изображения…";
   const source=URL.createObjectURL(file);objectUrls.push(source);const img=new Image();img.decoding="async";
   img.onerror=()=>{if(current===generation)status.textContent="Не удалось прочитать изображение";};
   img.onload=async()=>{
    if(current!==generation)return;if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth>12000||img.naturalHeight>12000){status.textContent="Недопустимый размер изображения";return;}
    for(const [size,name] of sizes){
     if(current!==generation)return;const canvas=document.createElement("canvas");canvas.width=size;canvas.height=size;
     const ctx=canvas.getContext("2d");if(!ctx)continue;ctx.drawImage(img,0,0,size,size);const blob=await blobOf(canvas);if(!blob)continue;generated.push({size,name,blob});
     const item=document.createElement("div");item.className="icon-preview";const thumb=document.createElement("img");const url=URL.createObjectURL(blob);objectUrls.push(url);thumb.src=url;thumb.alt=name;
     const label=document.createElement("p");label.textContent=size+" × "+size+" · "+name;item.append(thumb,label);preview.append(item);
    }
    html.textContent=generated.map(x=>'<link rel="icon" type="image/png" sizes="'+x.size+'x'+x.size+'" href="/'+x.name+'">').join("\n");
    manifest.textContent=JSON.stringify({name:"Моё приложение",short_name:"Приложение",icons:generated.filter(x=>x.size===192||x.size===512).map(x=>({src:"/"+x.name,sizes:x.size+"x"+x.size,type:"image/png"}))},null,2);
    download.disabled=!generated.length;status.textContent="Готово: "+generated.length+" файлов";
   };
   img.src=source;
  }
  input.addEventListener("change",()=>draw(input.files?.[0]),{signal:context.signal});
  download.addEventListener("click",()=>{for(const x of generated){const url=URL.createObjectURL(x.blob),a=document.createElement("a");a.href=url;a.download=x.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}},{signal:context.signal});
  copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(html.textContent);status.textContent="HTML скопирован";}catch{status.textContent="Браузер не разрешил доступ к буферу обмена";}},{signal:context.signal});
  context.onCleanup(()=>{generation++;clear();});return{root,destroy(){generation++;clear();}};
 }
};
