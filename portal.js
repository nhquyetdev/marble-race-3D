/* portal.js - the only file that talks to a game portal.
   On your own site it does nothing at all. On CrazyGames it loads their SDK, tells it when
   somebody is really playing, and asks for a video ad between two races, never during one.
   Test it on your own PC with a local server and  ?useLocalSdk=true  at the end of the address. */
const Portal=(()=>{
  const anc=location.ancestorOrigins?[...location.ancestorOrigins].join(' '):'';
  const active=/(^|\.)crazygames\./i.test(location.hostname)||/crazygames\./i.test(anc)||/^https?:\/\/[^/]*crazygames\./i.test(document.referrer)||/[?&]useLocalSdk=true/.test(location.search);
  let sdk=null,playing=false,sent=false,busy=false,isLoaded=false;
  const safe=f=>{try{return f()}catch(e){return null}};
  function sync(){if(!sdk||sent===playing)return;sent=playing;safe(()=>playing?sdk.game.gameplayStart():sdk.game.gameplayStop())}
  async function boot(){
    await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://sdk.crazygames.com/crazygames-sdk-v3.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
    const S=window.CrazyGames&&window.CrazyGames.SDK;if(!S)return;await S.init();if(!['crazygames','local'].includes(S.environment))return;sdk=S;
    safe(()=>sdk.game.loadingStart());if(isLoaded)safe(()=>sdk.game.loadingStop());
    // the portal's own mute button always wins
    const mute=s=>Snd.mute(!!(s&&s.muteAudio));safe(()=>{mute(sdk.game.settings);sdk.game.addSettingsChangeListener(mute)});
    // first visit: use the player's language when we have it
    const loc=safe(()=>sdk.user.systemInfo.locale)||'';if(FIRST&&/^vi/i.test(loc)&&phase==='menu'){O.lang='vi';applyLang();genKey='';if(TRK)regen()}
    // opened from a friend's link: same track
    const t=safe(()=>sdk.game.getInviteParam('track'));if(t&&phase==='menu'&&readShare(t)){$('#seed').value=O.seed;paintLen();drawHaz();$('#xrng').checked=!!O.xrng;if(TRK)regen()}
    sync()}
  if(active)boot().catch(e=>console.warn('portal',e));
  return{active,get busy(){return busy},
    loaded(){isLoaded=true;if(sdk)safe(()=>sdk.game.loadingStop())},
    start(){playing=true;sync()},stop(){playing=false;sync()},
    /* only for a real achievement: the marble you follow wins */
    happy(){if(sdk)safe(()=>sdk.game.happytime())},
    link(code){return sdk?safe(()=>sdk.game.inviteLink({track:code})):null},
    /* called when the player presses "race again" or "new track" */
    between(next){if(!sdk||busy){next();return}busy=true;let done=false,started=false;const end=()=>{if(done)return;done=true;busy=false;clearTimeout(wd);if(started)Snd.hold(false);next()};
      const wd=setTimeout(()=>{if(!started)end()},6000);
      try{sdk.ad.requestAd('midgame',{adStarted:()=>{started=true;Snd.hold(true)},adFinished:end,adError:end})}catch(e){end()}}}
})();
