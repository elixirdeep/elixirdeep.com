const API_BASE = "https://elixirdeep-store.deepakdkk2000.workers.dev";
const products = [];
const cart = [];
const money = n => "₹" + n.toLocaleString("en-IN");
const body = document.body;
const drawer = document.getElementById("cartDrawer");
const count = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const total = document.getElementById("cartTotal");

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("mainNav").classList.toggle("show"));
document.querySelectorAll("#mainNav a").forEach(a => a.addEventListener("click", () => document.getElementById("mainNav").classList.remove("show")));

function applyFilter(filter){
  document.querySelectorAll("#productGrid .product-card").forEach(card => { card.hidden = filter !== "all" && card.dataset.category !== filter; });
}
document.querySelectorAll("#shop .filter").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll("#shop .filter").forEach(b => b.classList.remove("active"));
  button.classList.add("active"); applyFilter(button.dataset.filter);
}));

function openCart(){body.classList.add("cart-open");drawer.setAttribute("aria-hidden","false");}
function closeCart(){body.classList.remove("cart-open");drawer.setAttribute("aria-hidden","true");}
document.getElementById("cartOpen").addEventListener("click",openCart);
document.getElementById("cartClose").addEventListener("click",closeCart);
document.getElementById("cartBackdrop").addEventListener("click",closeCart);

document.getElementById("productGrid").addEventListener("click", event => {
  const button = event.target.closest(".add-button");
  if(!button || button.disabled) return;
  playEdSound("add");
  const existing = cart.find(item => item.id === button.dataset.id);
  if(existing) existing.qty += 1;
  else cart.push({id:button.dataset.id,name:button.dataset.name,price:Number(button.dataset.price),qty:1});
  renderCart(); openCart();
});

function renderCart(){
  const qty = cart.reduce((sum,item)=>sum+item.qty,0);
  const subtotal = cart.reduce((sum,item)=>sum+item.price*item.qty,0);
  count.textContent = qty;
  total.textContent = money(subtotal);
  if(!cart.length){
    cartItems.innerHTML = '<p class="empty-cart">Your bag is empty. Find something for your next ride.</p>';
  } else {
    cartItems.innerHTML = cart.map((item,index)=>`
      <div class="cart-row">
        <div><strong>${escapeHTML(item.name)}</strong><small>${item.qty} × ${money(item.price)}</small></div>
        <div><strong>${money(item.qty*item.price)}</strong><br><button class="remove-item" data-remove="${index}">REMOVE</button></div>
      </div>`).join("");
    cartItems.querySelectorAll("[data-remove]").forEach(button=>button.addEventListener("click",()=>{
      cart.splice(Number(button.dataset.remove),1);renderCart();
    }));
  }
  const startButton=document.getElementById("checkoutStart");
  if(startButton){startButton.disabled=!cart.length;if(cart.length){startButton.hidden=false;document.getElementById("checkoutSuccess").hidden=true;}}
}

const checkoutStart=document.getElementById("checkoutStart");
const checkoutForm=document.getElementById("checkoutForm");
let activeOrderNumber="";
checkoutStart?.addEventListener("click",()=>{
  if(!cart.length)return;
  checkoutForm.hidden=false;
  checkoutStart.hidden=true;
  checkoutForm.scrollIntoView({behavior:"smooth",block:"nearest"});
});
checkoutForm?.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!cart.length)return;
  const submit=document.getElementById("submitOrder");
  const error=document.getElementById("checkoutError");
  const data=new FormData(checkoutForm);
  const address=[
    data.get("house"),data.get("street"),
    data.get("landmark") ? "Landmark: "+data.get("landmark") : "",
    data.get("city"),data.get("state"),data.get("pincode")
  ].filter(Boolean).join(", ");
  submit.disabled=true;
  submit.textContent="SAVING ORDER…";
  error.textContent="";
  try{
    const response=await fetch(API_BASE+"/api/orders",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        name:data.get("name"),phone:data.get("phone"),email:data.get("email"),
        address,house:data.get("house"),street:data.get("street"),landmark:data.get("landmark"),
        pincode:data.get("pincode"),city:data.get("city"),state:data.get("state"),
        items:cart.map(item=>({id:item.id,qty:item.qty}))
      })
    });
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||"Could not save your order. Please try again.");
    activeOrderNumber=result.order_number;
    document.getElementById("paymentOrder").textContent=result.order_number;
    document.getElementById("paymentTotal").textContent=money(Number(result.total));
    document.getElementById("payUPI").href=result.upi_url;
    checkoutForm.hidden=true;
    document.getElementById("paymentStep").hidden=false;
  }catch(err){
    error.textContent=err.message||"Network error. Please try again.";
    submit.disabled=false;
    submit.textContent="SAVE DETAILS & CONTINUE TO PAYMENT ↗";
  }
});
const paymentDone=document.getElementById("paymentDone");
paymentDone?.addEventListener("click",()=>{
  const form=document.getElementById("utrForm");
  form.hidden=false;
  form.scrollIntoView({behavior:"smooth",block:"nearest"});
  document.getElementById("utrReference")?.focus({preventScroll:true});
});
const utrForm=document.getElementById("utrForm");
utrForm?.addEventListener("submit",async event=>{
  event.preventDefault();
  const input=document.getElementById("utrReference");
  const error=document.getElementById("utrError");
  const submit=document.getElementById("submitUtr");
  const utr=input.value.trim().toUpperCase();
  if(!activeOrderNumber){error.textContent="Order reference missing. Please contact support.";return;}
  submit.disabled=true;submit.textContent="SUBMITTING…";error.textContent="";
  try{
    const response=await fetch(API_BASE+"/api/orders/utr",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({order_number:activeOrderNumber,utr_reference:utr})});
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||"Could not submit UTR. Please retry.");
    document.getElementById("paymentStep").hidden=true;
    document.getElementById("checkoutSuccess").hidden=false;
    document.getElementById("checkoutSuccess").textContent="Thank you! Your UPI reference has been submitted. Your order remains unpaid until ELIXIRDEEP verifies the payment.";
    cart.splice(0,cart.length);renderCart();checkoutStart.hidden=true;
  }catch(err){error.textContent=err.message||"Network error. Please retry.";submit.disabled=false;submit.textContent="SUBMIT UTR FOR VERIFICATION ↗";}
});
const swipePay=document.getElementById("swipePay");
const swipeKnob=document.getElementById("swipeKnob");
const payUPI=document.getElementById("payUPI");
if(swipePay&&swipeKnob&&payUPI){
  let startX=0,startOffset=0,offset=0,dragging=false,completed=false,pointerId=null;
  const maxOffset=()=>{
    const trackWidth=swipePay.getBoundingClientRect().width;
    const knobWidth=swipeKnob.getBoundingClientRect().width||50;
    return Math.max(0,trackWidth-knobWidth-12);
  };
  const paymentHref=()=>{
    const href=payUPI.getAttribute("href")||"";
    return /^upi:\/\//i.test(href)?href:"";
  };
  const launchUPI=()=>{
    const href=paymentHref();
    if(!href)return false;
    completed=true;
    swipePay.classList.add("is-complete");
    swipePay.setAttribute("aria-label","Opening UPI payment app");
    window.location.assign(href);
    return true;
  };
  const resetSwipe=()=>{
    offset=0;startOffset=0;
    swipeKnob.style.transform="translate3d(0,0,0)";
    swipePay.classList.remove("is-ready");
    swipePay.setAttribute("aria-valuenow","0");
  };
  swipePay.addEventListener("pointerdown",event=>{
    if(completed || (event.pointerType==="mouse" && event.button!==0))return;
    event.preventDefault();
    dragging=true;pointerId=event.pointerId;startX=event.clientX;startOffset=offset;
    try{swipePay.setPointerCapture(event.pointerId);}catch(_){}
  });
  swipePay.addEventListener("pointermove",event=>{
    if(!dragging||completed||event.pointerId!==pointerId)return;
    event.preventDefault();
    const limit=maxOffset();
    offset=Math.min(limit,Math.max(0,startOffset+event.clientX-startX));
    swipeKnob.style.transform="translate3d("+offset+"px,0,0)";
    const progress=limit?Math.round(offset/limit*100):0;
    swipePay.setAttribute("aria-valuenow",String(progress));
    swipePay.classList.toggle("is-ready",progress>=85);
  });
  const finishSwipe=event=>{
    if(!dragging || (event && event.pointerId!==pointerId))return;
    dragging=false;pointerId=null;
    if(offset>=maxOffset()*.85){
      if(!launchUPI())resetSwipe();
    }else resetSwipe();
  };
  swipePay.addEventListener("pointerup",finishSwipe);
  swipePay.addEventListener("pointercancel",()=>{dragging=false;pointerId=null;resetSwipe();});
  swipePay.addEventListener("lostpointercapture",()=>{if(dragging){dragging=false;pointerId=null;resetSwipe();}});
  swipePay.addEventListener("keydown",event=>{
    if((event.key==="Enter"||event.key===" ")&&!completed){event.preventDefault();launchUPI();}
  });
  payUPI.addEventListener("click",event=>{
    if(!paymentHref()){event.preventDefault();return;}
    completed=true;
  });
}

const productGrid = document.getElementById("productGrid");
const bikeProductsSection = document.getElementById("bikeProducts");
const bikeProductGrid = document.getElementById("bikeProductGrid");
let selectedBikeModel = "";
let selectedBikeFilter = "all";
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function loadProducts(){
  try {
    const response = await fetch(API_BASE + "/api/products");
    if(!response.ok) throw new Error("Products unavailable");
    const data = await response.json();
    products.splice(0, products.length, ...(data.items || []));
    productGrid.innerHTML = products.map(productCardHTML).join('') || '<p class="demo-note">New products coming soon. Please check back.</p>';
    const note = document.querySelector("#shop .demo-note");
    if(note) note.textContent = "Live catalogue and stock availability from ELIXIRDEEP.";
    const active = document.querySelector(".filter.active");
    applyFilter(active ? active.dataset.filter : "all");
    initProductGalleries(productGrid);
    initRevealAnimations(); // Make dynamically loaded product cards visible.
    if(selectedBikeModel) renderBikeProducts();
  } catch(error) {
    productGrid.innerHTML = '<p class="demo-note">Store catalogue is temporarily unavailable. Please refresh in a moment.</p>';
  }
}
loadProducts();
setInterval(loadProducts, 60000);

const bikeSearch = document.getElementById("bikeSearch");
const bikeResult = document.getElementById("bikeResult");
const bikeButtons = [...document.querySelectorAll(".bike-tag")];

function normalizeBikeName(value){
  return String(value || "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g,"");
}
function productMatchesBike(product, bike){
  const wanted = normalizeBikeName(bike);
  const category = normalizeBikeName(product.category);
  const tags = [...String(product.description || "").matchAll(/\[\[bike:([^\]]+)\]\]/gi)];
  return category === wanted || tags.some(match => normalizeBikeName(match[1]) === wanted);
}
function productCardHTML(product){
  const raw = String(product.description || "");
  const marker = raw.match(/^\[\[category:(helmet|accessories|riding-gear|apparel)\]\]\s*/i);
  const explicit = String(product.category || "").toLowerCase();
  const name = String(product.name || "");
  const inferred = /helmet|helmat|helmets/i.test(name) ? "helmet" : /jacket|glove|protect|riding gear/i.test(name) ? "riding-gear" : /tee|shirt|apparel/i.test(name) ? "apparel" : "accessories";
  const category = marker ? marker[1].toLowerCase() : (["helmet","accessories","riding-gear","apparel"].includes(explicit) ? explicit : inferred);
  const clean = raw.replace(/^\[\[category:(helmet|accessories|riding-gear|apparel)\]\]\s*/i, "").replace(/\[\[bike:[^\]]+\]\]/gi, "").trim();
  const stock = Math.max(0, Number(product.stock) || 0);
  const imageList = Array.isArray(product.images) ? product.images : (Array.isArray(product.image_urls) ? product.image_urls : String(product.image_url || "").split(/[\n,;]+/));
  const images = [...new Set(imageList.map(value => String(value || "").trim()).filter(value => /^https?:\/\//i.test(value)))];
  const gallery = images.length ? '<div class="product-visual product-gallery" data-gallery><div class="gallery-track">' + images.map((url,index) => '<img src="' + escapeHTML(url) + '" alt="' + escapeHTML(name) + ' — image ' + (index+1) + '" loading="lazy" class="' + (index===0?'active':'') + '">').join('') + '</div>' + (images.length>1 ? '<button class="gallery-arrow gallery-prev" type="button" aria-label="Previous image">‹</button><button class="gallery-arrow gallery-next" type="button" aria-label="Next image">›</button><div class="gallery-dots">' + images.map((_,index) => '<button type="button" class="gallery-dot ' + (index===0?'active':'') + '" data-slide="' + index + '" aria-label="Show image ' + (index+1) + '"></button>').join('') + '</div><span class="gallery-count">1 / ' + images.length + '</span>' : '') + '</div>' : '<div class="product-visual"><div class="product-symbol">ED</div></div>';
  return '<article class="product-card reveal" data-category="' + category + '">' + gallery + '<div class="product-info"><div><h3>' + escapeHTML(name) + '</h3><p>' + escapeHTML(clean || "ELIXIRDEEP riding essential") + '</p></div><strong>' + money(Number(product.price) || 0) + '</strong></div><button class="add-button" data-id="' + escapeHTML(product.id) + '" data-name="' + escapeHTML(name) + '" data-price="' + (Number(product.price) || 0) + '" ' + (stock < 1 ? "disabled" : "") + '>' + (stock < 1 ? "OUT OF STOCK" : "ADD TO BAG") + ' <span>＋</span></button></article>';
}
function initProductGalleries(root=document){
  root.querySelectorAll("[data-gallery]:not([data-gallery-ready])").forEach(gallery=>{
    const slides=[...gallery.querySelectorAll(".gallery-track img")];
    if(slides.length<2)return;
    let current=0, timer;
    const show=index=>{
      current=(index+slides.length)%slides.length;
      slides.forEach((img,i)=>img.classList.toggle("active",i===current));
      gallery.querySelectorAll(".gallery-dot").forEach((dot,i)=>dot.classList.toggle("active",i===current));
      const count=gallery.querySelector(".gallery-count"); if(count)count.textContent=(current+1)+" / "+slides.length;
    };
    const stop=()=>{if(timer)clearInterval(timer);};
    const start=()=>{stop();if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)timer=setInterval(()=>show(current+1),3500);};
    gallery.querySelector(".gallery-prev")?.addEventListener("click",()=>{show(current-1);start();});
    gallery.querySelector(".gallery-next")?.addEventListener("click",()=>{show(current+1);start();});
    gallery.querySelectorAll(".gallery-dot").forEach(dot=>dot.addEventListener("click",()=>{show(Number(dot.dataset.slide));start();}));
    let touchX=0;
    gallery.addEventListener("touchstart",event=>{touchX=event.changedTouches[0].clientX;},{passive:true});
    gallery.addEventListener("touchend",event=>{const dx=event.changedTouches[0].clientX-touchX;if(Math.abs(dx)>35){show(current+(dx<0?1:-1));start();}},{passive:true});
    gallery.dataset.galleryReady="1";start();
  });
}
function renderBikeProducts(){
  const matched = products.filter(product => productMatchesBike(product, selectedBikeModel));
  const visible = matched.filter(product => {
    if(selectedBikeFilter === "all") return true;
    const text = (String(product.name || "") + " " + String(product.description || "")).toLowerCase();
    if(selectedBikeFilter === "crash") return /crash.?guard|frame.?slider|engine.?guard/.test(text);
    if(selectedBikeFilter === "exhaust") return /exhaust|muffler|silencer/.test(text);
    if(selectedBikeFilter === "riding-gear") return /jacket|glove|protect|riding gear/.test(text);
    return !/crash.?guard|frame.?slider|engine.?guard|exhaust|muffler|silencer|jacket|glove|protect|riding gear/.test(text);
  });
  bikeProductGrid.innerHTML = visible.map(productCardHTML).join("");
  document.getElementById("bikeProductsEmpty").hidden = visible.length > 0;
  initProductGalleries(bikeProductGrid);
  initRevealAnimations();
}
function selectBike(name){
  bikeButtons.forEach(button=>button.classList.toggle("selected",button.textContent===name));
  selectedBikeModel = name;
  selectedBikeFilter = "all";
  document.getElementById("bikeProductsTitle").innerHTML = escapeHTML(name) + " <span>ACCESSORIES.</span>";
  document.getElementById("bikeProductsIntro").textContent = "Crash guards, exhausts and accessories listed for " + name + ". Only products explicitly tagged for this model appear here.";
  document.querySelectorAll("[data-bike-filter]").forEach(button=>button.classList.toggle("active",button.dataset.bikeFilter==="all"));
  bikeProductsSection.hidden = false;
  renderBikeProducts();
  bikeResult.textContent = "Showing products tagged for " + name + ".";
  bikeProductsSection.scrollIntoView({behavior:"smooth",block:"start"});
}
document.getElementById("bikeBack").addEventListener("click",()=>document.getElementById("bikes").scrollIntoView({behavior:"smooth",block:"start"}));
document.getElementById("bikeProductFilters").addEventListener("click",event=>{
  const button=event.target.closest("[data-bike-filter]");
  if(!button)return;
  selectedBikeFilter=button.dataset.bikeFilter;
  document.querySelectorAll("[data-bike-filter]").forEach(item=>item.classList.toggle("active",item===button));
  renderBikeProducts();
});
bikeProductGrid.addEventListener("click",event=>{
  const button=event.target.closest(".add-button");
  if(!button || button.disabled)return;
  playEdSound("add");
  const existing=cart.find(item=>item.id===button.dataset.id);
  if(existing)existing.qty+=1;
  else cart.push({id:button.dataset.id,name:button.dataset.name,price:Number(button.dataset.price),qty:1});
  renderCart();openCart();
});
bikeButtons.forEach(button=>button.addEventListener("click",()=>selectBike(button.textContent)));
bikeSearch.addEventListener("input",()=>{
  const query = bikeSearch.value.trim().toLowerCase();
  let visible = 0;
  bikeButtons.forEach(button=>{
    const match = button.textContent.toLowerCase().includes(query);
    button.hidden = !match;
    if(match) visible++;
  });
  bikeResult.textContent = query ? (visible ? visible + " matching bike model(s)." : "No model found. Contact us to request your bike.") : "Choose your bike to explore compatible accessories.";
});


// Tiny UI sound effects. Audio is created only after a user gesture (browser-safe).
let edAudioContext;
function playEdSound(kind="tap"){
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)return;
    edAudioContext ||= new AudioCtx();
    if(edAudioContext.state==="suspended") edAudioContext.resume();
    const now=edAudioContext.currentTime;
    const notes=kind==="pay"?[740,988]:kind==="add"?[520,780]:[620];
    notes.forEach((frequency,index)=>{
      const osc=edAudioContext.createOscillator();
      const gain=edAudioContext.createGain();
      osc.type="sine";osc.frequency.setValueAtTime(frequency,now+index*.075);
      gain.gain.setValueAtTime(.0001,now+index*.075);
      gain.gain.exponentialRampToValueAtTime(.075,now+index*.075+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,now+index*.075+.13);
      osc.connect(gain);gain.connect(edAudioContext.destination);
      osc.start(now+index*.075);osc.stop(now+index*.075+.15);
    });
  }catch(_){/* Sound is optional; checkout must still work if audio is blocked. */}
}

document.getElementById("payUPI")?.addEventListener("click", () => { if (cart.length) playEdSound("pay"); });


// Scroll reveal: subtle entrance animation, safe for reduced-motion users.
function initRevealAnimations(){
  const items=document.querySelectorAll(".reveal:not([data-reveal-ready])");
  if(!("IntersectionObserver" in window)){items.forEach(el=>el.classList.add("is-visible"));return;}
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target);}
  }),{threshold:.12,rootMargin:"0px 0px -35px 0px"});
  items.forEach(el=>{el.dataset.revealReady="1";observer.observe(el);});
}
document.addEventListener("DOMContentLoaded",initRevealAnimations);
initRevealAnimations();

// Original, lightweight phonk-inspired background loop (synthesized in-browser).
// iPhone/Safari requires a user tap before audio can start.
(() => {
  const button = document.getElementById("musicToggle");
  const label = document.getElementById("musicLabel");
  if (!button || !label) return;
  let ctx = null, master = null, noiseBuffer = null, timer = null, step = 0;
  const bpm = 134;
  const stepMs = 60000 / bpm / 4;

  function setupAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error("Web Audio is not supported in this browser.");
    if (ctx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const length = Math.floor(ctx.sampleRate * .25);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }

  function envelope(gain, start, peak, attack, decay) {
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), start + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, start + attack + decay);
  }
  function kick(t) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + .16);
    envelope(gain, t, .72, .006, .18);
    osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + .21);
  }
  function noiseHit(t, peak, duration, cutoff, q=0.7) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer;
    filter.type = "highpass"; filter.frequency.value = cutoff; filter.Q.value = q;
    envelope(gain, t, peak, .003, duration);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t); src.stop(t + duration + .025);
  }
  function bass(t, frequency) {
    const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = "sawtooth"; osc.frequency.setValueAtTime(frequency, t);
    filter.type = "lowpass"; filter.frequency.setValueAtTime(190, t); filter.frequency.exponentialRampToValueAtTime(75, t + .19);
    envelope(gain, t, .19, .008, .2);
    osc.connect(filter); filter.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + .24);
  }
  function cowbell(t, frequency) {
    [1, 1.48].forEach((ratio, index) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "square"; osc.frequency.value = frequency * ratio;
      envelope(gain, t, index ? .035 : .05, .002, .085);
      osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + .105);
    });
  }
  function tick() {
    const t = ctx.currentTime + .012;
    const s = step % 16;
    // Faster, more driving original phonk groove with syncopated kicks.
    if ([0, 3, 6, 8, 10, 14].includes(s)) kick(t);
    if ([4, 12].includes(s)) noiseHit(t, .28, .16, 1050, 1.2);
    if ([2, 6, 10, 14].includes(s)) noiseHit(t, .075, .075, 6400);
    else if (s % 2 === 0) noiseHit(t, .042, .045, 7800);
    if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) {
      const notes = {0:55,2:55,3:65.41,6:73.42,8:49,10:49,11:65.41,14:82.41};
      bass(t, notes[s]);
    }
    // A repeating minor-key cowbell hook with small variations.
    const hook = {1:587.33, 4:698.46, 6:783.99, 9:587.33, 11:523.25, 13:698.46, 15:783.99};
    if (hook[s]) cowbell(t, hook[s]);
    if (s === 7 || s === 15) noiseHit(t, .095, .12, 3600, 1.4);
    step++;
  }
  async function startMusic() {
    setupAudio();
    if (ctx.state === "suspended") await ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(.16, ctx.currentTime, .12);
    if (timer) clearInterval(timer);
    step = 0; tick(); timer = setInterval(tick, stepMs);
    button.classList.add("is-playing");
    button.setAttribute("aria-pressed", "true");
    button.setAttribute("aria-label", "Pause background phonk music");
    label.textContent = "PHONK PLAYING";
    try { localStorage.setItem("edMusicEnabled", "1"); } catch (_) {}
  }
  function stopMusic() {
    if (timer) clearInterval(timer);
    timer = null;
    if (ctx && master) master.gain.setTargetAtTime(.0001, ctx.currentTime, .045);
    button.classList.remove("is-playing");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Play background phonk music");
    label.textContent = "PLAY PHONK";
    try { localStorage.setItem("edMusicEnabled", "0"); } catch (_) {}
  }
  button.addEventListener("click", async () => {
    if (timer) { stopMusic(); return; }
    try { await startMusic(); }
    catch (_) { label.textContent = "TAP TO RETRY"; }
  });
  try {
    if (localStorage.getItem("edMusicEnabled") === "1") label.textContent = "TAP TO RESUME";
  } catch (_) {}
})();

