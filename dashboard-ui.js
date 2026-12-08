// Dashboard channel navigation: opens every channel inside the current page.
const styles = `<style id="channel-navigation-styles">
.channel-nav{display:grid;gap:14px;margin-top:22px;width:100%}.channel-category{overflow:hidden;border:1px solid #ffffff10;border-radius:12px;background:#ffffff04}.category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}.category-toggle:hover{color:#47ef98;background:#ffffff06}.category-chevron{color:#8f9d94;transition:transform .18s}.category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}.channel-list{display:grid;gap:4px;padding:0 6px 7px}.channel-list[hidden]{display:none}.channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}.channel-icon{width:18px;color:#82948a;text-align:center}.channel-link.active .channel-icon{color:#45ee98}.channel-page{max-width:980px;padding:28px;border:1px solid #16864c88;border-radius:19px;background:linear-gradient(135deg,#142019,#101419)}.channel-page h2{margin:0 0 12px;color:#f1f7f3;font-size:clamp(26px,4vw,36px)}.channel-page-intro{max-width:680px;margin:0;color:#c1c8d4;font-size:15px;line-height:1.75}.channel-eyebrow{margin:0 0 12px;color:#42f59b;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.channel-info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:24px}.channel-info-card{padding:16px;border:1px solid #ffffff14;border-radius:12px;background:#ffffff06}.channel-info-card strong{display:block;margin-bottom:7px}.channel-info-card span{color:#aebbb3;font-size:13px;line-height:1.6}.rules-document-shell{margin-top:24px;overflow:hidden;border:1px solid #5865f244;border-radius:16px;background:#0d1118}.rules-document-tabs{display:grid;grid-template-columns:1fr 1fr;background:#ffffff06}.rules-document-tab{min-height:58px;padding:12px 16px;border:0;border-right:1px solid #ffffff10;color:#bdc8d1;background:transparent;font:900 14px Arial,sans-serif;cursor:pointer}.rules-document-tab:last-child{border-right:0}.rules-document-tab.active{color:#fff;background:#5865f22e;box-shadow:inset 0 -3px #5865f2}.rules-document-frame-wrap{height:min(68vh,720px);background:#fff}.rules-document-frame{width:100%;height:100%;border:0}.channel-footnote{margin-top:22px;padding:14px 16px;border-left:3px solid #42f59b;border-radius:8px;color:#aebbb3;background:#ffffff08;font-size:13px;line-height:1.65}.channel-action-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}.channel-action{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:11px 16px;border:1px solid #42f59b;border-radius:11px;color:#09130e;background:#42f59b;font-size:13px;font-weight:900;text-decoration:none;cursor:pointer}.channel-action.secondary{border-color:#ffffff26;color:#e8eee9;background:#ffffff0a}@media(max-width:760px){.channel-page{padding:22px}.rules-document-tabs{grid-template-columns:1fr}.rules-document-tab{border-right:0;border-bottom:1px solid #ffffff10}.rules-document-frame-wrap{height:65vh}}
</style>`;

const script = `<script id="channel-navigation-script">
(()=>{
  const sidebar=document.querySelector('.sidebar,aside');
  const dashboard=document.querySelector('.dashboard');
  if(!sidebar||!dashboard)return;
  let nav=sidebar.querySelector('.side-nav,nav');
  if(!nav){nav=document.createElement('nav');sidebar.append(nav)}

  const groups=[
    {title:'ENTRADA',channels:[
      {name:'Início',icon:'⌂',key:'inicio'},
      {name:'Discord',icon:'◉',key:'discord'},
      {name:'Regras',icon:'≡',key:'regras'},
      {name:'Termos de Serviço',icon:'§',key:'termos'},
      {name:'Privacidade',icon:'◇',key:'privacidade'}
    ]},
    {title:'Exército Brasileiro',channels:[
      {name:'Entregar',icon:'✦',key:'entregar'},
      {name:'Hierarquia',icon:'♧',key:'hierarquia'},
      {name:'Rebaixamento',icon:'↓',key:'rebaixamento'},
      {name:'Exílio',icon:'⛨',key:'exilio'}
      {name:'Ban',icon:'※',key:'ban'}
    ]}
  ];

  const pages={
    discord:{title:'Discord',icon:'◉',category:'Entrada',intro:'Faça parte da comunidade oficial do Exército Brasileiro e acompanhe avisos, treinamentos e atividades.',cards:[['Avisos','Acompanhe comunicados oficiais da comunidade.'],['Treinamentos','Confira as atividades divulgadas pela liderança.'],['Comunidade','Converse com os membros nos canais oficiais.']],action:'Entrar no servidor',url:'https://discord.gg/exercitobielebzinho'},
    regras:{title:'Regras',icon:'≡',category:'Entrada',intro:'Consulte os documentos oficiais diretamente nesta página.',cards:[['Regras Gerais','Leia as orientações completas da organização.'],['Normas e Procedimentos','Confira os procedimentos oficiais aplicáveis aos membros.']],rules:true},
    entregar:{title:'Entregar',icon:'✦',category:'Exército Brasileiro',intro:'Área para consultar e organizar entregas de patente após treinamentos ou revogações.',cards:[['Treino','Confirme a conclusão do treinamento.'],['Revogação','Use o procedimento indicado pela liderança.'],['Conferência','Verifique usuário, patente e motivo.']],note:'Esta página não altera patentes automaticamente.'},
    rebaixamento:{title:'Rebaixamento',icon:'↓',category:'Exército Brasileiro',intro:'Área informativa para consultar procedimentos de rebaixamento de patente.',cards:[['Autorização','Confirme a decisão da liderança.'],['Dados','Tenha usuário, patente e motivo.'],['Registro','Atualize os registros oficiais após a autorização.']],note:'Siga sempre os procedimentos e autorizações oficiais.'},
    exilio:{title:'Exílio',icon:'⛨',category:'Exército Brasileiro',intro:'Consulte orientações gerais sobre exílio e encaminhe dúvidas aos responsáveis.',cards:[['Análise','Reúna os dados relevantes.'],['Autorização','Confirme a decisão da liderança.'],['Procedimento','Siga as regras oficiais da organização.']],note:'Esta página não executa ações no grupo automaticamente.'}
    ban:{title:'Ban',icon:'※',category:'Exército Brasileiro',intro:'Aqui será um seção de banimentos que ainda está em desenvolvimento, logo logo estará feito.',cards:[['Análise','Bom, é preciso as comprovações suficientes para conseguir fazer o relatório de Ban'],['Autorização','Confirme a decisão da liderança.'],['Procedimento','Siga as regras oficiais da organização.']],note:'Esta página não executa ações no grupo automaticamente.'}
  };

  let inicioHTML=null;
  let activeKey=null;

  function saveInicio(){if(!inicioHTML)inicioHTML=dashboard.innerHTML}
  function setActive(key){nav.querySelectorAll('.channel-link').forEach(link=>{const on=link.dataset.channel===key;link.classList.toggle('active',on);on?link.setAttribute('aria-current','page'):link.removeAttribute('aria-current')})}
  function card(title,text){const article=document.createElement('article');article.className='channel-info-card';const strong=document.createElement('strong');strong.textContent=title;const span=document.createElement('span');span.textContent=text;article.append(strong,span);return article}

  function renderChannel(key){const page=pages[key];if(!page)return;saveInicio();setActive(key);dashboard.replaceChildren();const heading=document.createElement('h1');heading.className='page-title';const icon=document.createElement('span');icon.className='home-icon';icon.textContent=page.icon;heading.append(icon,document.createTextNode(page.title));const underline=document.createElement('div');underline.className='underline';const section=document.createElement('section');section.className='channel-page';const eyebrow=document.createElement('p');eyebrow.className='channel-eyebrow';eyebrow.textContent=page.category;const title=document.createElement('h2');title.textContent=page.title;const intro=document.createElement('p');intro.className='channel-page-intro';intro.textContent=page.intro;section.append(eyebrow,title,intro);const grid=document.createElement('div');grid.className='channel-info-grid';page.cards.forEach(item=>grid.append(card(item[0],item[1])));section.append(grid);
    if(page.rules){const docs=[{name:'Regras Gerais',url:'https://docs.google.com/document/d/1t1sc1MhtWPk0JshnKp77r7xgGs5CNdW6Ya38fL6viL8/preview'},{name:'Normas e Procedimentos',url:'https://docs.google.com/document/d/1Ab22KKMeZf_mpGNEM2L9RTGLKSuReiIi0PirTZ3ltug/preview'}];const shell=document.createElement('div');shell.className='rules-document-shell';const tabs=document.createElement('div');tabs.className='rules-document-tabs';const wrap=document.createElement('div');wrap.className='rules-document-frame-wrap';const frame=document.createElement('iframe');frame.className='rules-document-frame';frame.title=docs[0].name;frame.loading='lazy';frame.src=docs[0].url;docs.forEach((doc,index)=>{const tab=document.createElement('button');tab.type='button';tab.className='rules-document-tab'+(index===0?' active':'');tab.textContent=doc.name;tab.addEventListener('click',()=>{tabs.querySelectorAll('.rules-document-tab').forEach(item=>item.classList.remove('active'));tab.classList.add('active');frame.title=doc.name;frame.src=doc.url});tabs.append(tab)});wrap.append(frame);shell.append(tabs,wrap);section.append(shell)}
    if(page.action){const row=document.createElement('div');row.className='channel-action-row';const action=document.createElement('button');action.type='button';action.className='channel-action';action.textContent=page.action;action.addEventListener('click',()=>window.open(page.url,'_blank','noopener,noreferrer'));row.append(action);section.append(row)}
    if(page.note){const note=document.createElement('div');note.className='channel-footnote';note.textContent=page.note;section.append(note)}dashboard.append(heading,underline,section);activeKey=key}

  function renderInicio(){if(inicioHTML)dashboard.innerHTML=inicioHTML;setActive('inicio');activeKey='inicio'}

  nav.className='channel-nav';nav.replaceChildren();
  groups.forEach(group=>{const section=document.createElement('section');section.className='channel-category';const toggle=document.createElement('button');toggle.type='button';toggle.className='category-toggle';toggle.setAttribute('aria-expanded','true');const label=document.createElement('span');label.textContent=group.title;const chevron=document.createElement('span');chevron.className='category-chevron';chevron.textContent='▾';toggle.append(label,chevron);const list=document.createElement('div');list.className='channel-list';toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));list.hidden=open});group.channels.forEach(channel=>{const link=document.createElement('a');link.className='channel-link';link.href='#';link.dataset.channel=channel.key;link.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();['inicio','hierarquia','termos','privacidade'].includes(channel.key)?location.assign('/'+channel.key):renderChannel(channel.key)});const icon=document.createElement('span');icon.className='channel-icon';icon.textContent=channel.icon;icon.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=channel.name;link.append(icon,name);list.append(link)});section.append(toggle,list);nav.append(section)});

  setActive(location.pathname==='/hierarquia'?'hierarquia':'inicio');
})();
</script>`;

const publicNavigationStyles = `<style id="eb-public-navigation-styles">
.eb-public-nav{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px max(5%,calc((100% - 1120px)/2));border-bottom:1px solid #ffffff18;background:#0b100ecc}
.eb-public-nav .eb-brand{color:#f3f7f4;font-size:14px;font-weight:900;letter-spacing:1px;text-decoration:none}
.eb-public-nav nav{display:flex;flex-wrap:wrap;gap:16px}
.eb-public-nav nav a{color:#bdc9c1;font-size:12px;font-weight:800;text-decoration:none}
.eb-public-nav nav a:hover{color:#42f59b}
.eb-public-footer{padding:16px;text-align:center;color:#829188;font-size:12px}
.eb-public-footer a{margin:0 7px;color:#42f59b;text-decoration:none}
@media(max-width:600px){.eb-public-nav{align-items:flex-start;flex-direction:column}.eb-public-nav nav{gap:12px}}
</style>`;
const publicNavigation = `<header class="eb-public-nav"><a class="eb-brand" href="/">EB | EXÉRCITO BRASILEIRO</a><nav aria-label="Navegação principal"><a href="/">Portal</a><a href="/entrar-roblox">Entrar com Roblox</a><a href="https://discord.gg/exercitobielebzinho" target="_blank" rel="noopener noreferrer">Discord</a><a href="/termos">Termos</a><a href="/privacidade">Privacidade</a></nav></header>`;
module.exports = function registerDashboardUi(app) {
  app.use((req, res, next) => {
    const originalSend = res.send;
    res.send = function sendWithUnifiedNavigation(body) {
      const path = req.path;
      if (typeof body === "string" && body.includes("</body>") && body.includes("<html") &&
          path !== "/" && path !== "/inicio" && path !== "/hierarquia" && path !== "/auth/roblox/callback") {
        body = body.replace("</head>", publicNavigationStyles + "</head>")
          .replace("<body>", "<body>" + publicNavigation);
        if (["/entrar-roblox", "/roblox-entrar/entrar-pela-bio", "/termos", "/privacidade"].includes(path)) {
          body = body.replace("</body>", '<footer class="eb-public-footer">Portal do Exército Brasileiro · <a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></footer></body>');
        }
      }
      if (typeof body === "string" && body.includes("</body>") &&
          (path === "/inicio" || path === "/hierarquia")) {
        body = body.replace("</head>", styles + "</head>").replace("</body>", script + "</body>");
      }
      return originalSend.call(this, body);
    };
    next();
  });
};
