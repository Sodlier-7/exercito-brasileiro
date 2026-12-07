// Adds collapsible channel groups to the existing dashboard HTML without changing
// the server's Roblox verification or hierarchy routes.
const express = require("express");
const originalSend = express.response.send;

const dashboardStyles = `<style id="dashboard-channel-navigation">
  .channel-nav{display:grid;gap:14px;margin-top:22px}
  .channel-category{overflow:hidden;border:1px solid #ffffff0d;border-radius:12px;background:#ffffff04}
  .category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}
  .category-toggle:hover{color:#47ef98;background:#ffffff06}
  .category-chevron{color:#8f9d94;font-size:13px;transition:transform .18s ease}
  .category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}
  .channel-list{display:grid;gap:4px;padding:0 6px 7px}
  .channel-list[hidden]{display:none}
  .channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}
  .channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}
  .channel-icon{width:18px;color:#82948a;text-align:center;font-size:14px}
  .channel-link.active .channel-icon,.channel-link:hover .channel-icon{color:#45ee98}
  .channel-content{max-width:760px;padding:28px;border:1px solid #16864c88;border-radius:19px;background:linear-gradient(135deg,#142019,#121916)}
  .channel-kicker{margin:0 0 10px;color:#42f59b;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase}
  .channel-content h2{margin:0 0 12px;color:#f1f7f3;font-size:clamp(25px,4vw,36px)}
  .channel-description{margin:0;color:#aebbb3;font-size:15px;line-height:1.7}
  .channel-note{margin-top:22px;padding:14px 16px;border-left:3px solid #42f59b;border-radius:8px;color:#aebbb3;background:#ffffff08;font-size:13px;line-height:1.6}
  @media(max-width:760px){.channel-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px;margin:12px 0}.channel-category{align-self:start}}
</style>`;

const dashboardScript = `<script id="dashboard-channel-navigation-script">
(()=>{
  const nav=document.querySelector(".side-nav");
  const dashboard=document.querySelector(".dashboard");
  if(!nav||!dashboard)return;
  const categories=[
    {name:"ENTRADA",items:[
      {name:"Início",icon:"⌂",href:"/inicio",description:"Página inicial do Quartel Geral."},
      {name:"Discord",icon:"◉",description:"Acesso e informações do Discord oficial."},
      {name:"Regras",icon:"≡",description:"Consulte as regras e orientações da comunidade."}
    ]},
    {name:"Exército Brasileiro",items:[
      {name:"Entregar",icon:"✦",description:"Informações sobre a entrega e apresentação no Exército Brasileiro."},
      {name:"Hierarquia",icon:"♧",href:"/hierarquia",description:"Consulte as patentes e divisões do grupo."},
      {name:"Rebaixamento",icon:"↓",description:"Informações sobre procedimentos de rebaixamento."},
      {name:"Exilio",icon:"⛨",description:"Informações e orientações sobre exílio."}
    ]}
  ];
  nav.className="channel-nav";
  nav.replaceChildren();
  const selectChannel=(item,link)=>{
    nav.querySelectorAll(".channel-link").forEach(el=>{el.classList.remove("active");el.removeAttribute("aria-current")});
    link.classList.add("active");link.setAttribute("aria-current","page");
    if(item.name==="Início"){
      if(location.pathname!=="/inicio")location.assign("/inicio");
      else location.reload();
      return;
    }
    if(item.name==="Hierarquia"){
      if(location.pathname!=="/hierarquia")location.assign("/hierarquia");
      else location.reload();
      return;
    }
    dashboard.innerHTML=`<h1 class="page-title"><span class="home-icon">${item.icon}</span>${item.name}</h1><div class="underline"></div><section class="channel-content"><p class="channel-kicker">${item.category}</p><h2>${item.name}</h2><p class="channel-description">${item.description}</p><div class="channel-note">Este canal já está disponível no menu. O conteúdo poderá ser preenchido aqui depois.</div></section>`;
    document.title=item.name+" | Quartel Geral";
    history.replaceState(null,"",location.pathname+"#"+encodeURIComponent(item.name.toLowerCase().replaceAll(" ","-")));
  };
  for(const category of categories){
    const section=document.createElement("section");section.className="channel-category";
    const toggle=document.createElement("button");toggle.type="button";toggle.className="category-toggle";toggle.setAttribute("aria-expanded","true");
    const title=document.createElement("span");title.textContent=category.name;
    const chevron=document.createElement("span");chevron.className="category-chevron";chevron.textContent="▾";chevron.setAttribute("aria-hidden","true");
    toggle.append(title,chevron);
    const list=document.createElement("div");list.className="channel-list";
    toggle.addEventListener("click",()=>{const open=toggle.getAttribute("aria-expanded")==="true";toggle.setAttribute("aria-expanded",String(!open));list.hidden=open});
    for(const item of category.items){
      item.category=category.name;
      const link=document.createElement("a");link.className="channel-link";link.href=item.href||"#";
      const icon=document.createElement("span");icon.className="channel-icon";icon.textContent=item.icon;icon.setAttribute("aria-hidden","true");
      const label=document.createElement("span");label.textContent=item.name;link.append(icon,label);
      if((item.href&&item.href===location.pathname)||(!item.href&&location.pathname==="/inicio"&&item.name==="Início")){
        link.classList.add("active");link.setAttribute("aria-current","page");
      }
      link.addEventListener("click",event=>{if(item.href){return}event.preventDefault();selectChannel(item,link)});
      list.append(link);
    }
    section.append(toggle,list);nav.append(section);
  }
})();
</script>`;

express.response.send = function patchedSend(body) {
  const path = this.req && this.req.path;
  if ((path === "/inicio" || path === "/hierarquia") && typeof body === "string" && body.includes("</body>")) {
    body = body.replace("</head>", `${dashboardStyles}</head>`).replace("</body>", `${dashboardScript}</body>`);
  }
  return originalSend.call(this, body);
};
