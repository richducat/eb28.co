// Ad-page tracking. Fill metaPixel / msUet once those tags exist. applePt is the App Store Connect provider token.
var CFG={ga:"G-J5PT51QF5E",metaPixel:"",msUet:"",applePt:""};
(function(d,w){var pg=d.body.dataset.page,q=new URLSearchParams(location.search),ct=("lp_"+pg+"_"+(q.get("utm_source")||"direct")+"_"+(q.get("utm_content")||"")).replace(/[^\w-]/g,"").slice(0,40);
function load(u){var s=d.createElement("script");s.async=true;s.src=u;d.head.appendChild(s)}
w.dataLayer=w.dataLayer||[];w.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",CFG.ga);load("https://www.googletagmanager.com/gtag/js?id="+CFG.ga);
if(CFG.metaPixel){var n=w.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};w._fbq=n;n.push=n;n.loaded=true;n.version="2.0";n.queue=[];load("https://connect.facebook.net/en_US/fbevents.js");fbq("init",CFG.metaPixel);fbq("track","PageView")}
if(CFG.msUet){w.uetq=w.uetq||[];var s=d.createElement("script");s.async=true;s.src="https://bat.bing.com/bat.js";s.onload=function(){w.uetq=new UET({ti:CFG.msUet,q:w.uetq});w.uetq.push("pageLoad")};d.head.appendChild(s)}
d.querySelectorAll("a[data-store]").forEach(function(a){if(CFG.applePt)a.href+="?pt="+CFG.applePt+"&ct="+encodeURIComponent(ct)+"&mt=8";
a.addEventListener("click",function(){gtag("event","app_store_click",{page:pg,location:a.dataset.store,transport_type:"beacon"});if(w.fbq)fbq("track","Lead",{content_name:pg});if(CFG.msUet)w.uetq.push("event","app_store_click",{event_label:pg})})});
var st=d.querySelector(".stick"),h=d.querySelector(".hero .btn");if("IntersectionObserver" in w)new IntersectionObserver(function(e){st.hidden=e[0].isIntersecting||e[0].boundingClientRect.top>0}).observe(h)})(document,window);
