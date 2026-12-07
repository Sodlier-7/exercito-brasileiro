// Adds the dashboard channel categories to the sidebar rendered by index.js.
const express = require("express");
const originalSend = express.response.send;

const styles = `<style id="channel-navigation-styles">
.channel-nav{display:grid;gap:14px;margin-top:22px;width:100%}.channel-category{overflow:hidden;border:1px solid #ffffff10;border-radius:12px;background:#ffffff04}.category-toggle{display:flex;width:100%;align-items:center;justify-content:space-between;padding:12px;color:#dce7df;background:transparent;border:0;text-align:left;font:inherit;font-size:11px;font-weight:900;letter-spacing:1.15px;cursor:pointer}.category-toggle:hover{color:#47ef98;background:#ffffff06}.category-chevron{color:#8f9d94;transition:transform .18s}.category-toggle[aria-expanded="false"] .category-chevron{transform:rotate(-90deg)}.channel-list{display:grid;gap:4px;padding:0 6px 7px}.channel-list[hidden]{display:none}.channel-link{display:flex;align-items:center;gap:10px;padding:10px;border-radius:9px;color:#bdc9c1;font-size:13px;font-weight:700;text-decoration:none;transition:background .15s,color .15s}.channel-link:hover,.channel-link.active{color:#45ee98;background:#ffffff0c}.channel-icon{width:18px;color:#82948a;text-align:center}.channel-link.active .channel-icon,.channel-link:hover .channel-icon{color:#45ee98}.delivery-shortcut{display:block;margin-top:18px;padding:20px 22px;border:1px solid #16864c88;border-radius:16px;color:inherit;background:linear-gradient(135deg,#142019,#121916);text-decoration:none}.delivery-shortcut-title{display:flex;align-items:center;gap:10px;margin:0 0 8px;color:#f1f7f3;font-size:17px;font-weight:900}.delivery-shortcut-icon{display:grid;width:30px;height:30px;place-items:center;border:1px solid #42f59b88;border-radius:9px;color:#42f59b}.delivery-shortcut-description{margin:0;color:#aebbb3;font-size:13px;line-height:1.6}@media(max-width:760px){.channel-nav{gap:9px;margin:12px 0}.channel-category{align-self:start}}
</style>`;

const script = `<script id="channel-navigation-script">
(()=>{
  const sidebar=document.querySelector('.sidebar,aside');
  if(!sidebar)return;
  let nav=sidebar.querySelector('.side-nav,nav');
  if(!nav){nav=document.createElement('nav');sidebar.append(nav)}
  const dashboard=document.querySelector('.dashboard');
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
  nav.className='channel-nav';
  nav.replaceChildren();
  groups.forEach(group=>{
    const section=document.createElement('section');section.className='channel-category';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='category-toggle';toggle.setAttribute('aria-expanded','true');
    const label=document.createElement('span');label.textContent=group.title;
    const chevron=document.createElement('span');chevron.className='category-chevron';chevron.textContent='▾';chevron.setAttribute('aria-hidden','true');toggle.append(label,chevron);
    const list=document.createElement('div');list.className='channel-list';
    toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));list.hidden=open});
    group.channels.forEach(channel=>{
      const link=document.createElement('a');link.className='channel-link';link.href=channel.path;
      const icon=document.createElement('span');icon.className='channel-icon';icon.textContent=channel.icon;icon.setAttribute('aria-hidden','true');
      const name=document.createElement('span');name.textContent=channel.name;link.append(icon,name);
      if(location.pathname.replace(/\\/$/,'')===channel.path){link.classList.add('active');link.setAttribute('aria-current','page')}
      list.append(link);
    });
    section.append(toggle,list);nav.append(section);
  });
  if(location.pathname==='/inicio'&&dashboard){
    const grid=dashboard.querySelector('.grid');
    if(grid&&!dashboard.querySelector('.delivery-shortcut')){
      const shortcut=document.createElement('a');shortcut.className='delivery-shortcut';shortcut.href='/entregar';
      const title=document.createElement('h2');title.className='delivery-shortcut-title';
      const icon=document.createElement('span');icon.className='delivery-shortcut-icon';icon.textContent='✦';icon.setAttribute('aria-hidden','true');
      title.append(icon,document.createTextNode('Entregar'));
      const description=document.createElement('p');description.className='delivery-shortcut-description';description.textContent='Clique aqui para entregar patentes depois de um treino ou revogação.';
      shortcut.append(title,description);grid.insertAdjacentElement('afterend',shortcut);
    }
  }
})();
</script>`;

express.response.send=function sendWithChannelNavigation(body){
  const path=this.req&&this.req.path;
  if((path==='/inicio'||path==='/hierarquia')&&typeof body==='string'&&body.includes('</body>')){
    body=body.replace('</head>',styles+'</head>').replace('</body>',script+'</body>');
  }
  return originalSend.call(this,body);
};
