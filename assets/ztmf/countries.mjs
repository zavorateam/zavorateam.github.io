export default {
  apiVersion:1,root:"output",props:{source:{type:"string",required:false,default:"/assets/loaded.xml"}},events:{},
  create(context){
    const root=document.createElement("section");root.className="country-component";
    const status=document.createElement("p");status.className="loading";status.textContent="Загрузка данных стран…";
    const wrap=document.createElement("div");wrap.className="table-container";
    const table=document.createElement("table");table.hidden=true;
    const columns=[["name","Страна"],["fullname","Полное наименование"],["english","На английском"],["alpha2","Alpha2"],["alpha3","Alpha3"],["iso","ISO"],["location","Часть света"],["location-precise","Расположение"]];
    const thead=document.createElement("thead"),tr=document.createElement("tr");
    for(const [,label] of columns){const th=document.createElement("th");th.scope="col";th.textContent=label;tr.append(th);}
    thead.append(tr);const tbody=document.createElement("tbody");table.append(thead,tbody);wrap.append(table);root.append(status,wrap);
    const controller=new AbortController();
    (async()=>{try{
      const url=new URL(context.props.source||"/assets/loaded.xml",location.href);if(url.origin!==location.origin)throw Error("Country data must be same-origin");
      const res=await fetch(url.href,{credentials:"same-origin",signal:controller.signal});if(!res.ok)throw Error("HTTP "+res.status);
      const xml=new DOMParser().parseFromString(await res.text(),"application/xml");if(xml.querySelector("parsererror"))throw Error("Некорректный XML");
      const countries=[...xml.getElementsByTagName("country")];if(!countries.length||countries.length>1000)throw Error("Неожиданное число записей");
      for(const country of countries){const row=document.createElement("tr");for(const [field] of columns){const td=document.createElement("td");td.textContent=country.getElementsByTagName(field)[0]?.textContent?.trim()||"—";row.append(td);}tbody.append(row);}
      status.remove();table.hidden=false;
    }catch(error){if(!controller.signal.aborted){status.textContent="Не удалось загрузить список стран: "+error.message;status.classList.add("error");}}})();
    context.onCleanup(()=>controller.abort());return{root,destroy(){controller.abort();}};
  }
};
