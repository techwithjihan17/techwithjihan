(function(){
var C=window.TWJ,R=document.documentElement;
window.sb=supabase.createClient(C.SUPABASE_URL,C.SUPABASE_KEY);
window.DEF={name:"Tech with Jihan",tagline:"Phones fixed. Phones found.",sub:"Repair, accessories and quality-checked second-hand phones. iPhone, Android, all brands.",whatsapp:C.WHATSAPP,phone:"+91 74390 96206",address:"Hatisala, Six Lane, New Town, Kolkata – 700135",logo:"",accent:"#2f5bff",brand:"#0b1f4b",mode:"auto"};
window.S=Object.assign({},DEF);
var FB="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#0b1f4b"/><text x="20" y="25" font-size="13" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial">TWJ</text></svg>');
function lum(h){var n=parseInt(h.slice(1),16);return(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255}
function pick(){var v=null;try{v=localStorage.getItem("twj-theme")}catch(x){}return v||S.mode||"auto"}
function dark(){var m=pick();return m==="dark"||(m==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)}
window.paint=function(){
var m=pick();if(m==="auto")R.removeAttribute("data-theme");else R.setAttribute("data-theme",m);
var ac=S.accent||DEF.accent,br=S.brand||DEF.brand;if(dark()&&lum(ac)<.3)ac="#ffffff";
R.style.setProperty("--ac",ac);R.style.setProperty("--acx",lum(ac)>.6?"#000":"#fff");
R.style.setProperty("--br",br);R.style.setProperty("--brx",lum(br)>.6?"#000":"#fff");
document.querySelectorAll("[data-s]").forEach(function(el){var v=S[el.dataset.s];if(v!=null)el.textContent=v});
document.querySelectorAll("img.mark").forEach(function(i){i.onerror=function(){i.onerror=null;i.src=FB};var u=S.logo||"logo.png";if(i.getAttribute("src")!==u)i.src=u;else if(i.complete&&i.naturalWidth===0)i.src=FB});
var ic=document.querySelector("link[rel=icon]");if(ic)ic.href=S.logo||"logo.png";
var wa=document.getElementById("wa");if(wa)wa.href="https://wa.me/"+S.whatsapp+"?text="+encodeURIComponent("Hi "+S.name+", I have a question.");
document.querySelectorAll("[data-tel]").forEach(function(a){a.href="tel:"+String(S.phone).replace(/[^\d+]/g,"")});
var t=document.getElementById("tt");if(t)t.textContent={auto:"🖥️",light:"☀️",dark:"🌙"}[pick()];
var ad=document.body.dataset.page==="admin";document.title=ad?"Admin – "+S.name:S.name+" – Mobile Repair, Accessories & Second-Hand Phones"};
document.addEventListener("click",function(v){if(v.target.id!=="tt")return;var o=["auto","light","dark"],n=o[(o.indexOf(pick())+1)%3];try{localStorage.setItem("twj-theme",n)}catch(x){}paint()});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",paint);
paint();
window.siteReady=sb.from("site_settings").select("data").eq("id",1).maybeSingle().then(function(r){if(r.data&&r.data.data)Object.assign(S,r.data.data);paint()},function(){paint()});
})();
