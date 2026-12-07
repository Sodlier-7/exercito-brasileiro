// Dashboard channel navigation and Discord landing page.
const express = require("express");
const originalSend = express.response.send;

const styles = `<style id="channel-navigation-styles">
.channel-nav{display:grid;gap:14px;margin-top:22px}.channel-category{overflow:hidden;border:1px solid #ffffff0d;border-radius:12px;background:#ffffff04}.category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}.category-toggle:hover{color:#47ef98;background:#ffffff06}.category-chevron{color:#8f9d94;font-size:13px;transition:transform .18s ease}.category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}.channel-list{display:grid;gap:4px;padding:0 6px 7px}.channel-list[hidden]{display:none}.channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}.channel-icon{width:18px;color:#82948a;text-align:center;font-size:14px}.channel-link.active .channel-icon,.channel-link:hover .channel-icon{color:#45ee98}.channel-content{max-width:760px;padding:28px;border:1px solid #16864c88;border-radius:19px;background:linear-gradient(135deg,#142019,#121916)}.channel-kicker{margin:0 0 10px;color:#42f59b;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.channel-content h2{margin:0 0 12px;color:#f1f7f3;font-size:clamp(25px,4vw,36px)}.channel-description{margin:0;color:#aebbb3;font-size:15px;line-height:1.7}.channel-note{margin-top:22px;padding:14px 16px;border-left:3px solid #42f59b;border-radius:8px;color:#aebbb3;background:#ffffff08;font-size:13px;line-height:1.6}.discord-card{position:relative;overflow:hidden;max-width:760px;padding:30px;border:1px solid #5865f280;border-radius:19px;background:radial-gradient(circle at top right,#5865f52e,transparent 38%),linear-gradient(135deg,#171c28,#101419)}.discord-card:after{position:absolute;width:220px;height:220px;right:-130px;bottom:-150px;border-radius:50%;background:#5865f520;content:""}.discord-badge{display:inline-flex;align-items:center;gap:8px;margin-bottom:16px;padding:8px 12px;border:1px solid #5865f28c;border-radius:999px;color:#bfc7ff;background:#5865f517;font-size:11px;font-weight:900;letter-spacing:1.3px;text-transform:uppercase}.discord-badge-dot{width:8px;height:8px;border-radius:50%;background:#57f287;box-shadow:0 0 12px #57f287}.discord-card h2{margin:0 0 12px;font-size:clamp(28px,5vw,42px)}.discord-card p{max-width:590px;margin:0;color:#c1c8d4;line-height:1.7}.discord-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}.discord-button{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:12px 18px;border:1px solid #5865f2;border-radius:12px;color:#fff;background:linear-gradient(135deg,#7289da,#5865f2);box-shadow:0 10px 28px #5865f228;font-size:14px;font-weight:900;text-decoration:none;transition:transform .16s,filter .16s}.discord-button:hover{transform:translateY(-2px);filter:brightness(1.08)}.discord-button.secondary{border-color:#ffffff24;color:#edf1ff;background:#ffffff0a;box-shadow:none}.discord-features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:22px}.discord-feature{position:relative;z-index:1;padding:14px;border:1px solid #ffffff14;border-radius:12px;background:#ffffff06}.discord-feature strong{display:block;margin-bottom:5px;color:#f1f4ff;font-size:13px}.discord-feature span{color:#9ea8b9;font-size:12px;line-height:1.5}.delivery-shortcut{display:block;margin-top:18px;padding:20px 22px;border:1px solid #16864c88;border-radius:16px;color:inherit;background:linear-gradient(135deg,#142019,#121916);text-decoration:none;transition:transform .16s,border-color .16s,background .16s}.delivery-shortcut:hover{transform:translateY(-2px);border-color:#42f59b}.delivery-shortcut-title{display:flex;align-items:center;gap:10px;margin:0 0 8px;color:#f1f7f3;font-size:17px;font-weight:900}.delivery-shortcut-icon{display:grid;width:30px;height:30px;place-items:center;border:1px solid #42f59b88;border-radius:9px;color:#42f59b;background:#42f59b12}.delivery-shortcut-description{margin:0;color:#aebbb3;font-size:13px;line-height:1.6}.delivery-shortcut-arrow{margin-left:auto;color:#42f59b;font-size:20px}@media(max-width:760px){.channel-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px;margin:12px 0}.channel-category{align-self:start}.discord-features{grid-template-columns:1fr}.discord-card{padding:22px}.discord-actions{flex-direction:column}.discord-button{width:100%}}
</style>`;

const script = `<script id="channel-navigation-script">
(()=>{
  const nav=document.querySelector('.side-nav');
  const dashboard=document.querySelector('.dashboard');
  if(!nav||!dashboard)return;
  const groups=[
    {title:'ENTRADA',channels:[
      {name:'Início',icon:'⌂',path:'/inicio',description:'Página inicial do Quartel Geral.'},
      {name:'Discord',icon:'◉',description:'Entre na comunidade oficial do Exército Brasileiro no Discord.'},
      {name:'Regras',icon:'≡',description:'Consulte as regras e orientações da comunidade.'}
    ]},
    {title:'Exército Brasileiro',channels:[
      {name:'Entregar',icon:'✦',description:'Clique aqui para entregar patentes depois de um treino ou revogação.'},
      {name:'Hierarquia',icon:'♧',path:'/hierarquia',description:'Consulte as patentes e divisões do grupo.'},
      {name:'Rebaixamento',icon:'↓',description:'Informações sobre procedimentos de rebaixamento.'},
      {name:'Exilio',icon:'⛨',description:'Informações e orientações sobre exílio.'}
    ]}
  ];

  function showDiscord(link){
    nav.querySelectorAll('.channel-link').forEach(item=>{item.classList.remove('active');item.removeAttribute('aria-current')});
    link.classList.add('active');link.setAttribute('aria-current','page');
    dashboard.replaceChildren();
    const heading=document.createElement('h1');heading.className='page-title';
    const icon=document.createElement('span');icon.className='home-icon';icon.textContent='◉';heading.append(icon,document.createTextNode('Discord'));
    const underline=document.createElement('div');underline.className='underline';
    const card=document.createElement('section');card.className='discord-card';
    const badge=document.createElement('div');badge.className='discord-badge';badge.innerHTML='<span class="discord-badge-dot"></span> Comunidade oficial';
    const title=document.createElement('h2');title.textContent='Exército Brasileiro no Discord';
    const text=document.createElement('p');text.textContent='Junte-se à comunidade oficial para acompanhar avisos, participar de treinamentos, conversar com os membros e receber novidades do Exército Brasileiro.';
    const actions=document.createElement('div');actions.className='discord-actions';
    const invite=document.createElement('a');invite.className='discord-button';invite.href='https://discord.gg/exercitobielebzinho';invite.target='_blank';invite.rel='noopener noreferrer';invite.innerHTML='◉ <span>Entrar no servidor</span>'; 
    const copy=document.createElement('button');copy.type='button';copy.className='discord-button secondary';copy.textContent='Copiar convite';
    copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('https://discord.gg/exercitobielebzinho');copy.textContent='Convite copiado!'}catch(error){copy.textContent='discord.gg/exercitobielebzinho'}});
    actions.append(invite,copy);
    const features=document.createElement('div');features.className='discord-features';
    [['Avisos oficiais','Receba comunicados e informações importantes.'],['Treinamentos','Acompanhe horários e atividades da comunidade.'],['Contato direto','Converse com membros e lideranças.']].forEach(feature=>{const box=document.createElement('div');box.className='discord-feature';box.innerHTML='<strong>'+feature[0]+'</strong><span>'+feature[1]+'</span>';features.append(box)});
    card.append(badge,title,text,actions,features);dashboard.append(heading,underline,card);
    document.title='Discord | Quartel Geral';
    history.replaceState(null,'','/inicio#discord');
  }

  function showChannel(channel,groupName,link){
    nav.querySelectorAll('.channel-link').forEach(item=>{item.classList.remove('active');item.removeAttribute('aria-current')});
    link.classList.add('active');link.setAttribute('aria-current','page');
    if(channel.name==='Discord'){showDiscord(link);return}
    if(channel.path){if(location.pathname!==channel.path)location.assign(channel.path);return}
    dashboard.replaceChildren();
    const heading=document.createElement('h1');heading.className='page-title';
    const icon=document.createElement('span');icon.className='home-icon';icon.textContent=channel.icon;heading.append(icon,document.createTextNode(channel.name));
    const underline=document.createElement('div');underline.className='underline';
    const card=document.createElement('section');card.className='channel-content';
    const kicker=document.createElement('p');kicker.className='channel-kicker';kicker.textContent=groupName;
    const title=document.createElement('h2');title.textContent=channel.name;
    const description=document.createElement('p');description.className='channel-description';description.textContent=channel.description;
    const note=document.createElement('div');note.className='channel-note';note.textContent=channel.description;
    card.append(kicker,title,description,note);dashboard.append(heading,underline,card);
    document.title=channel.name+' | Quartel Geral';history.replaceState(null,'',location.pathname+'#'+channel.name.toLowerCase().replace(/ /g,'-'));
  }

  nav.className='channel-nav';nav.replaceChildren();
  groups.forEach(group=>{
    const section=document.createElement('section');section.className='channel-category';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='category-toggle';toggle.setAttribute('aria-expanded','true');
    const label=document.createElement('span');label.textContent=group.title;
    const chevron=document.createElement('span');chevron.className='category-chevron';chevron.textContent='▾';chevron.setAttribute('aria-hidden','true');toggle.append(label,chevron);
    const list=document.createElement('div');list.className='channel-list';
    toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));list.hidden=open});
    group.channels.forEach(channel=>{
      const link=document.createElement('a');link.className='channel-link';link.href=channel.path||'#';
      const channelIcon=document.createElement('span');channelIcon.className='channel-icon';channelIcon.textContent=channel.icon;channelIcon.setAttribute('aria-hidden','true');
      const name=document.createElement('span');name.textContent=channel.name;link.append(channelIcon,name);
      if(channel.path===location.pathname){link.classList.add('active');link.setAttribute('aria-current','page')}
      link.addEventListener('click',event=>{if(!channel.path||channel.name==='Discord'){event.preventEvent();showChannel(channel,group.title,link)}});
      list.append(link);
    });
    section.append(toggle,list);nav.append(section);
  });

  if(location.pathname==='/inicio'){
    const grid=dashboard.querySelector('.grid');
    if(grid){
      const shortcut=document.createElement('a');shortcut.className='delivery-shortcut';shortcut.href='#entregar';shortcut.setAttribute('aria-label','Entregar patentes');
      const title=document.createElement('h2');title.className='delivery-shortcut-title';
      const icon=document.createElement('span');icon.className='delivery-shortcut-icon';icon.textContent='✦';icon.setAttribute('aria-hidden','true');
      const titleText=document.createElement('span');titleText.textContent='Entregar';
      const arrow=document.createElement('span');arrow.className='delivery-shortcut-arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');title.append(icon,titleText,arrow);
      const description=document.createElement('p');description.className='delivery-shortcut-description';description.textContent='Clique aqui para entregar patentes depois de um treino ou revogação.';shortcut.append(title,description);
      shortcut.addEventListener('click',event=>{event.preventDefault();const link=[...nav.querySelectorAll('.channel-link')].find(item=>item.textContent.trim().includes('Entregar'));if(link)link.click()});grid.insertAdjacentElement('afterend',shortcut);
    }
  }
})();
</script>`;

express.response.send = function sendWithChannelNavigation(body) {
  const path=this.req&&this.req.path;
  if((path==='/'||path==='\/inicio'||path==='\/hierarquia')&&typeof body==='string'&&body.includes('</body>')){body=body.replace('</head>',`${styles}</head>`).replace('</body>',`${script}</body>`)}
  if(typeof body==='string'&&body.includes('</body>')&&(path==='/inicio'||path==='/hierarquia')){body=body.replace('</head>',`${styles}</head>`).replace('</body>',`${script}</body>`)}
  return originalSend.call(this,body);
};
