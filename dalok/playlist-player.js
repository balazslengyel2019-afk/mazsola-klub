/* Shared playlist controls; the YouTube playlist remains the source of truth. */
(()=> {
 const frame=document.querySelector('iframe[data-mz-playlist]');
 if(!frame)return;
 const listId=frame.dataset.mzPlaylist;
 const playerBox=frame.closest('.playlist-player');
 if(!playerBox||!/^PL[A-Za-z0-9_-]+$/.test(listId))return;
 const panel=document.createElement('section');
 panel.className='mz-playlist-panel';
 panel.setAttribute('aria-label','A lejátszási lista dalai');
 panel.innerHTML='<div class="mz-playlist-toolbar"><strong>A válogatás dalai</strong><span class="mz-playlist-position" aria-live="polite"></span><button type="button" data-prev disabled>‹ Előző</button><button type="button" data-next disabled>Következő ›</button></div><p class="mz-playlist-status">A dalok listájának betöltése…</p><ol class="mz-playlist-items"></ol>';
 frame.after(panel);
 const status=panel.querySelector('.mz-playlist-status'),items=panel.querySelector('.mz-playlist-items'),position=panel.querySelector('.mz-playlist-position'),prev=panel.querySelector('[data-prev]'),next=panel.querySelector('[data-next]');
 let player, ids=[],catalog=new Map(), rendered='', selected=-1, ready=false, pendingId=null, pendingTimer=null;
 const jumpMessage=document.createElement('p');jumpMessage.className='mz-playlist-status';jumpMessage.setAttribute('role','status');jumpMessage.hidden=true;panel.insertBefore(jumpMessage,items);
 const message=text=>{jumpMessage.textContent=text;jumpMessage.hidden=!text;};
 const resolvePending=()=>{if(!pendingId||!ready||!ids.length)return;const index=ids.indexOf(pendingId);if(index<0){pendingId=null;clearTimeout(pendingTimer);message('Ez a dal jelenleg nem szerepel a YouTube-válogatásban. Válasszatok egy másik dalt a listából.');return;}pendingId=null;clearTimeout(pendingTimer);try{player.playVideoAt(index);message('');}catch(e){message('A dal most nem indítható. Próbáljátok meg újra.');}};
 document.addEventListener('click',e=>{const link=e.target.closest('a[data-playlist-video]');if(!link)return;e.preventDefault();pendingId=link.dataset.playlistVideo;document.querySelector('#playlist')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});message('A kiválasztott dal betöltése…');clearTimeout(pendingTimer);pendingTimer=setTimeout(()=>{if(pendingId){pendingId=null;message('A lejátszási lista még nem érhető el. Indítsátok el a lejátszót, majd válasszátok ki újra a dalt.');}},15000);if(ready)sync();});
 const clean=s=>s.split('|')[0].trim();
 const sync=()=>{
   if(!ready)return;
   try{
     const current=player.getPlaylist()||[];
     if(!current.length){status.textContent='A dalok listája a lejátszás indításakor is betöltődhet.';return;}
     ids=current;
     const key=ids.join(',')+':'+catalog.size;
     if(key!==rendered){rendered=key;selected=-1;items.replaceChildren();ids.forEach((id,index)=>{
       const song=catalog.get(id),li=document.createElement('li'),button=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span');
       button.type='button';button.dataset.index=index;img.src='https://i.ytimg.com/vi/'+encodeURIComponent(id)+'/default.jpg';img.alt='';img.loading='lazy';img.width=120;img.height=90;
       label.textContent=(index+1)+'. '+(song?clean(song.title):'Dal');button.append(img,label);
       button.addEventListener('click',()=>player.playVideoAt(index));li.append(button);items.append(li);
     });}
     const index=player.getPlaylistIndex();
     if(index!==selected){selected=index;for(const btn of items.querySelectorAll('button')){if(Number(btn.dataset.index)===index)btn.setAttribute('aria-current','true');else btn.removeAttribute('aria-current');}}
     position.textContent=(index>=0?(index+1)+' / ':'')+ids.length+' videó';status.hidden=true;prev.disabled=index<=0;next.disabled=index>=ids.length-1;resolvePending();
   }catch(e){}
 };
 prev.addEventListener('click',()=>{if(ready)player.previousVideo()});
 next.addEventListener('click',()=>{if(ready)player.nextVideo()});
 fetch('/songs.json').then(r=>r.ok?r.json():[]).then(data=>{catalog=new Map(data.map(s=>[s.id,s]));sync()}).catch(()=>{});
 const fallback=()=>{if(!ids.length)status.textContent='A teljes válogatás a lejátszó alatt található YouTube-linken is megnyitható.'};
 const init=()=>{if(player)return;player=new YT.Player(frame,{events:{onReady:()=>{ready=true;sync();if(!ids.length){try{if(player.getPlayerState()===-1)player.cuePlaylist({listType:'playlist',list:listId});}catch(e){}}},onStateChange:sync,onError:fallback}});};
 if(window.YT&&typeof YT.Player==='function')init();else{
   const previous=window.onYouTubeIframeAPIReady;
   window.onYouTubeIframeAPIReady=()=>{if(typeof previous==='function')previous();init()};
   if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;script.onerror=fallback;document.head.append(script);}
 }
 setTimeout(()=>{sync();fallback()},8000);
 const retry=setInterval(()=>{if(ready)sync();},1000);setTimeout(()=>clearInterval(retry),30000);
})();
