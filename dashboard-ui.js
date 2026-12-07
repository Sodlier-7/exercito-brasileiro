// Sidebar navigation plus same-site pages for each dashboard channel.
const express = require("express");
const originalSend = express.response.send;
const originalApplicationGet = express.application.get;
const channelPaths = ["/discord", "/regras", "/entregar", "/rebaixamento", "/exilio"];

// Reuse the existing authenticated dashboard handler for channel URLs, so every
// channel keeps the same layout and access checks as /inicio.
express.application.get = function registerDashboardChannel(path, ...handlers) {
  const result = originalApplicationGet.call(this, path, ...handlers);
  if (path === "/inicio" && typeof handlers[0] === "function") {
    for (const channelPath of channelPaths) {
      originalApplicationGet.call(this, channelPath, (req, res, next) => handlers[0](req, res, next));
    }
  }
  return result;
};

const styles = `<style id="channel-navigation-styles">
.channel-nav{display:grid;gap:14px;margin-top:22px;width:100%}.channel-category{overflow:hidden;border:1px solid #ffffff10;border-radius:12px;background:#ffffff04}.category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}.category-toggle:hover{color:#47ef98;background:#ffffff06}.category-chevron{color:#8f9d94;transition:transform .18s}.category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}.channel-list{display:grid;gap:4px;padding:0 6px 7px}.channel-list[hidden]{display:none}.channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}.channel-icon{width:18px;color:#82948a;text-align:center}.channel-link.active .channel-icon,.channel-link:hover .channel-icon{color:#45ee98}.channel-page{max-width:900px;padding:28px;border:1px solid #16864c88;border-radius:19px;background:radial-gradient(circle at top right,#42f59b18,transparent 38%),linear-gradient(135deg,#142019,#101419)}.channel-page.discord-page{border-color:#5865f280;background:radial-gradient(circle at top right,#5865f52e,transparent 38%),linear-gradient(135deg,#171c28,#101419)}.channel-page h2{margin:0 0 12px;color:#f1f7f3;font-size:clamp(26px,4vw,36px)}.channel-page-intro{max-width:680px;margin:0;color:#c1c8d4;font-size:15px;line-height:1.75}.channel-eyebrow{margin:0 0 12px;color:#42f59b;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.channel-page.discord-page .channel-eyebrow{color:#aab3ff}.channel-info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:24px}.channel-info-card{padding:16px;border:1px solid #ffffff14;border-radius:12px;background:#ffffff06}.channel-info-card strong{display:block;margin-bottom:7px;color:#f1f4ff;font-size:14px}.channel-info-card span{color:#aebbb3;font-size:13px;line-height:1.6}.channel-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}.channel-action{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:11px 16px;border:1px solid #42f59b;border-radius:11px;color:#09130e;background:#42f59b;font-size:13px;font-weight:900;text-decoration:none;cursor:pointer}.discord-page .channel-action{border-color:#5865f2;color:#fff;background:#5865f2}.channel-action.secondary{border-color:#ffffff26;color:#e8eee9;background:#ffffff0a}.channel-footnote{margin-top:22px;padding:14px 16px;border-left:3px solid #42f59b;border-radius:8px;color:#aebbb3;background:#ffffff08;font-size:13px;line-height:1.65}.delivery-shortcut{display:block;margin-top:18px;padding:20px 22px;border:1px solid #16864c88;border-radius:16px;color:inherit;background:linear-gradient(135deg,#142019,#121916);text-decoration:none}.delivery-shortcut-title{display:flex;align-items:center;gap:10px;margin:0 0 8px;color:#f1f7f3;font-size:17px;font-weight:900}.delivery-shortcut-icon{display:grid;width:30px;height:30px;place-items:center;border:1px solid #42f59b88;border-radius:9px;color:#42f59b}.delivery-shortcut-description{margin:0;color:#aebbb3;font-size:13px;line-height:1.6}@media(max-width:760px){.channel-nav{gap:9px;margin:12px 0}.channel-category{align-self:start}.channel-page{padding:22px}.channel-actions{flex-direction:column}.channel-action{width:100%}}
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
      {name:'Início',icon:'⌂',path:'/inicio'},
      {name:'Discord',icon:'◉',path:'/discord'},
      {name:'Regras',icon:'≡',path:'/regras'}
    ]},
    {title:'Exército Brasileiro',channels:[
      {name:'Entregar',icon:'✦',path:'/entregar'},
      {name:'Hierarquia',icon:'♧',path:'/hierarquia'},
      {name:'Rebaixamento',icon:'↓',path:'/rebaixamento'},
      {name:'Exílio',icon:'⛨',path:'/exilio'}
    ]}
  ];
  const pages={
    '/discord':{title:'Discord',icon:'◉',category:'ENTRADA',intro:'Faça parte da comunidade oficial do Exército Brasileiro. Entre para acompanhar avisos, conversar com os membros e ficar por dentro das atividades.',cards:[['Avisos','Acompanhe comunicados e novidades da comunidade.'],['Treinamentos','Confira informações e atividades divulgadas pela equipe.'],['Comunidade','Converse com os membros e conheça o grupo.']],action:'Entrar no servidor',url:'https://discord.gg/exercitobielebzinho',discord:true},
    '/regras':{title:'Regras',icon:'≡',category:'ENTRADA',intro:'Este espaço reúne orientações gerais para uma convivência respeitosa e organizada. Consulte também as regras oficiais divulgadas pela liderança.',cards:[['Respeito','Trate os demais membros com educação e cordialidade.'],['Organização','Use os canais e espaços de acordo com o assunto.'],['Orientações oficiais','Em caso de dúvida, confirme as regras vigentes com a liderança.']],note:'As orientações oficiais da organização prevalecem; esta página é informativa e não substitui os comunicados da liderança.'},
    '/entregar':{title:'Entregar',icon:'✦',category:'Exército Brasileiro',intro:'Clique aqui para entregar patentes depois de um treino ou revogação. Confira as informações e siga o procedimento orientado pela liderança.',cards:[['Treino','Registre a entrega após a conclusão do treinamento.'],['Revogação','Use o procedimento indicado para uma revogação oficial.'],['Conferência','Verifique usuário, patente e motivo antes de enviar.']],note:'Para concluir a entrega, procure o canal ou responsável indicado pela liderança no Discord.'},
    '/rebaixamento':{title:'Rebaixamento',icon:'↓',category:'Exército Brasileiro',intro:'Área informativa para consultar e organizar os procedimentos de rebaixamento de patente.',cards:[['Antes de registrar','Confirme que a decisão foi autorizada pela liderança.'],['Dados necessários','Tenha em mãos o usuário, a patente e o motivo.'],['Após o procedimento','Comunique os responsáveis e atualize os registros oficiais.']],note:'Esta página não altera patentes automaticamente. Siga os procedimentos oficiais e confirme a autorização antes de qualquer ação.'},
    '/exilio':{title:'Exílio',icon:'⛨',category:'Exército Brasileiro',intro:'Consulte orientações gerais sobre o processo de exílio e encaminhe dúvidas aos responsáveis.',cards:[['Análise','Reúna as informações relevantes para a análise do caso.'],['Autorização','Confirme a decisão com a liderança competente.'],['Comunicação','Siga o procedimento oficial e registre a decisão nos canais apropriados.']],note:'Esta página é informativa e não executa ações no grupo. Decisões devem seguir as regras e autorizações oficiais.'}
  };
  function makeCard(title,text){const card=document.createElement('article');card.className='channel-info-card';const heading=document.createElement('strong');heading.textContent=title;const body=document.createElement('span');body.textContent=text;card.append(heading,body);return card}
  function renderPage(path){
    const page=pages[path];if(!page)return;
    nav.querySelectorAll('.channel-link').forEach(link=>{const active=link.getAttribute('href')===path;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')});
    dashboard.replaceChildren();
    const heading=document.createElement('h1');heading.className='page-title';const icon=document.createElement('span');icon.className='home-icon';icon.textContent=page.icon;heading.append(icon,document.createTextNode(page.title));
    const underline=document.createElement('div');underline.className='underline';
    const section=document.createElement('section');section.className='channel-page'+(page.discord?' discord-page':'');
    const eyebrow=document.createElement('p');eyebrow.className='channel-eyebrow';eyebrow.textContent=page.category;
    const title=document.createElement('h2');title.textContent=page.discord?'Comunidade oficial no Discord':page.title;
    const intro=document.createElement('p');intro.className='channel-page-intro';intro.textContent=page.intro;
    section.append(eyebrow,title,intro);
    const grid=document.createElement('div');grid.className='channel-info-grid';page.cards.forEach(item=>grid.append(makeCard(item[0],item[1])));section.append(grid);
    if(page.action){const actions=document.createElement('div');actions.className='channel-actions';const action=document.createElement('a');action.className='channel-action';action.href=page.url;action.target='_blank';action.rel='noopener noreferrer';action.textContent=page.action;actions.append(action);section.append(actions)}
    if(page.note){const note=document.createElement('div');note.className='channel-footnote';note.textContent=page.note;section.append(note)}
    dashboard.append(heading,underline,section);document.title=page.title+' | Quartel Geral';
  }
  nav.className='channel-nav';nav.replaceChildren();
  groups.forEach(group=>{
    const section=document.createElement('section');section.className='channel-category';const toggle=document.createElement('button');toggle.type='button';toggle.className='category-toggle';toggle.setAttribute('aria-expanded','true');
    const label=document.createElement('span');label.textContent=group.title;const chevron=document.createElement('span');chevron.className='category-chevron';chevron.textContent='▾';chevron.setAttribute('aria-hidden','true');toggle.append(label,chevron);
    const list=document.createElement('div');list.className='channel-list';toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));list.hidden=open});
    group.channels.forEach(channel=>{const link=document.createElement('a');link.className='channel-link';link.href=channel.path;const icon=document.createElement('span');icon.className='channel-icon';icon.textContent=channel.icon;icon.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=channel.name;link.append(icon,name);list.append(link)});
    section.append(toggle,list);nav.append(section);
  });
  const currentPath=location.pathname.replace(/\\/$/,'')||'/inicio';
  if(pages[currentPath])renderPage(currentPath);
  else{const current=nav.querySelector('.channel-link[href="'+currentPath+'"]');if(current){current.classList.add('active');current.setAttribute('aria-current','page')}}
  if(currentPath==='/inicio'){
    const grid=dashboard.querySelector('.grid');if(grid&&!dashboard.querySelector('.delivery-shortcut')){const shortcut=document.createElement('a');shortcut.className='delivery-shortcut';shortcut.href='/entregar';const title=document.createElement('h2');title.className='delivery-shortcut-title';const icon=document.createElement('span');icon.className='delivery-shortcut-icon';icon.textContent='✦';icon.setAttribute('aria-hidden','true');title.append(icon,document.createTextNode('Entregar'));const description=document.createElement('p');description.className='delivery-shortcut-description';description.textContent='Clique aqui para entregar patentes depois de um treino ou revogação.';shortcut.append(title,description);grid.insertAdjacentElement('afterend',shortcut)}
  }
})();
</script>`;

express.response.send=function sendWithChannelNavigation(body){
  const path=this.req&&this.req.path;
  const dashboardPaths=new Set(['/inicio','/hierarquia',...channelPaths]);
  if(dashboardPaths.has(path)&&typeof body==='string'&&body.includes('</body>'))body=body.replace('</head>',styles+'</head>').replace('</body>',script+'</body>');
  return originalSend.call(this,body);
};
