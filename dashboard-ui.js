// Adds collapsible channel groups and the home-page delivery shortcut.
const express = require("express");
const originalSend = express.response.send;

const styles = `<style id="channel-navigation-styles">
.channel-nav{display:grid;gap:14px;margin-top:22px}.channel-category{overflow:hidden;border:1px solid #ffffff0d;border-radius:12px;background:#ffffff04}.category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}.category-toggle:hover{color:#47ef98;background:#ffffff06}.category-chevron{color:#8f9d94;font-size:13px;transition:transform .18s ease}.category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}.channel-list{display:grid;gap:4px;padding:0 6px 7px}.channel-list[hidden]{display:none}.channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}.channel-icon{width:18px;color:#82948a;text-align:center;font-size:14px}.channel-link.active .channel-icon,.channel-link:hover .channel-icon{color:#45ee98}.channel-content{max-width:760px;padding:28px;border:1px solid #16864c88;border-radius:19px;background:linear-gradient(135deg,#142019,#121916)}.channel-kicker{margin:0 0 10px;color:#42f59b;font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.channel-content h2{margin:0 0 12px;color:#f1f7f3;font-size:clamp(25px,4vw,36px)}.channel-description{margin:0;color:#aebbb3;font-size:15px;line-height:1.7}.channel-note{margin-top:22px;padding:14px 16px;border-left:3px solid #42f59b;border-radius:8px;color:#aebbb3;background:#ffffff08;font-size:13px;line-height:1.6}.delivery-shortcut{display:block;margin-top:18px;padding:20px 22px;border:1px solid #16864c88;border-radius:16px;color:inherit;background:linear-gradient(135deg,#142019,#121916);text-decoration:none;transition:transform .16s,border-color .16s,background .16s}.delivery-shortcut:hover{transform:translateY(-2px);border-color:#42f59b;background:linear-gradient(135deg,#17291e,#121916)}.delivery-shortcut-title{display:flex;align-items:center;gap:10px;margin:0 0 8px;color:#f1f7f3;font-size:17px;font-weight:900}.delivery-shortcut-icon{display:grid;width:30px;height:30px;place-items:center;border:1px solid #42f59b88;border-radius:9px;color:#42f59b;background:#42f59b12}.delivery-shortcut-description{margin:0;color:#aebbb3;font-size:13px;line-height:1.6}.delivery-shortcut-arrow{float:right;color:#42f59b;font-size:20px}
@media(max-width:760px){.channel-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px;margin:12px 0}.channel-category{align-self:start}}
</style>`;

const script = `<script id="channel-navigation-script">
(()=>{
  const nav=document.querySelector('.side-nav');
  const dashboard=document.querySelector('.dashboard');
  if(!nav||!dashboard)return;
  const groups=[
    {title:'ENTRADA',channels:[
      {name:'Início',icon:'⌂',path:'/inicio',description:'Página inicial do Quartel Geral.'},
      {name:'Discord',icon:'◉',description:'Acesso e informações do Discord oficial.'},
      {name:'Regras',icon:'≡',description:'Consulte as regras e orientações da comunidade.'}
    ]},
    {title:'Exército Brasileiro',channels:[
      {name:'Entregar',icon:'✦',description:'Clique aqui para entregar patentes depois de um treino ou revogação.'},
      {name:'Hierarquia',icon:'♧',path:'/hierarquia',description:'Consulte as patentes e divisões do grupo.'},
      {name:'Rebaixamento',icon:'↓',description:'Informações sobre procedimentos de rebaixamento.'},
      {name:'Exilio',icon:'⛨',description:'Informações e orientações sobre exílio.'}
    ]}
  ];
  function showChannel(channel,groupName,link){
    nav.querySelectorAll('.channel-link').forEach(item=>{item.classList.remove('active');item.removeAttribute('aria-current')});
    link.classList.add('active');link.setAttribute('aria-current','page');
    if(channel.path){if(location.pathname!==channel.path)location.assign(channel.path);return}
    dashboard.replaceChildren();
    const heading=document.createElement('h1');heading.className='page-title';
    const icon=document.createElement('span');icon.className='home-icon';icon.textContent=channel.icon;
    heading.append(icon,document.createTextNode(channel.name));
    const underline=document.createElement('div');underline.className='underline';
    const card=document.createElement('section');card.className='channel-content';
    const kicker=document.createElement('p');kicker.className='channel-kicker';kicker.textContent=groupName;
    const title=document.createElement('h2');title.textContent=channel.name;
    const description=document.createElement('p');description.className='channel-description';description.textContent=channel.description;
    const note=document.createElement('div');note.className='channel-note';note.textContent=channel.name==='Entregar'?channel.description:'Canal criado. O conteúdo poderá ser preenchido aqui depois.';
    card.append(kicker,title,description,note);dashboard.append(heading,underline,card);
    document.title=channel.name+' | Quartel Geral';
    history.replaceState(null,'',location.pathname+'#'+channel.name.toLowerCase().replace(/ /g,'-'));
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
      link.addEventListener('click',event=>{if(!channel.path){event.preventDefault();showChannel(channel,group.title,link)}});
      list.append(link);
    });
    section.append(toggle,list);nav.append(section);
  });

  if(location.pathname==='/inicio'){
    const grid=dashboard.querySelector('.grid');
    if(grid){
      const shortcut=document.createElement('a');shortcut.className='delivery-shortcut';shortcut.href='#entregar';shortcut.setAttribute('aria-label','Entregar: Clique aqui para entregar patentes depois de um treino ou revogação.');
      const title=document.createElement('h2');title.className='delivery-shortcut-title';
      const icon=document.createElement('span');icon.className='delivery-shortcut-icon';icon.textContent='✦';icon.setAttribute('aria-hidden','true');
      const titleText=document.createElement('span');titleText.textContent='Entregar';
      const arrow=document.createElement('span');arrow.className='delivery-shortcut-arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');
      title.append(icon,titleText,arrow);
      const description=document.createElement('p');description.className='delivery-shortcut-description';description.textContent='Clique aqui para entregar patentes depois de um treino ou revogação.';
      shortcut.append(title,description);
      shortcut.addEventListener('click',event=>{event.preventDefault();const link=[...nav.querySelectorAll('.channel-link')].find(item=>item.textContent.trim()==='✦Entregar');if(link)link.click()});
      grid.insertAdjacentElement('afterend',shortcut);
    }
  }
})();
</script>`;

express.response.send = function sendWithChannelNavigation(body) {
  const path = this.req && this.req.path;
  if ((path === '/inicio' || path === '/hierarquia') && typeof body === 'string' && body.includes('</body>')) {
    body = body.replace('</head>', `${styles}</head>`).replace('</body>', `${script}</body>`);
  }
  return originalSend.call(this, body);
};
