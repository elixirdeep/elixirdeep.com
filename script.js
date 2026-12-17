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
  document.querySelectorAll(".product-card").forEach(card => { card.hidden = filter !== "all" && card.dataset.category !== filter; });
}
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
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
        <div><strong>${item.name}</strong><small>${item.qty} × ${money(item.price)}</small></div>
        <div><strong>${money(item.qty*item.price)}</strong><br><button class="remove-item" data-remove="${index}">REMOVE</button></div>
      </div>`).join("");
    cartItems.querySelectorAll("[data-remove]").forEach(button=>button.addEventListener("click",()=>{
      cart.splice(Number(button.dataset.remove),1);renderCart();
    }));
  }
  const orderText = cart.map(item=>`${item.name} x ${item.qty} — ${money(item.price*item.qty)}`).join("\n");
  const message = "Hello ELIXIRDEEP, I would like to enquire about this order:\n" + orderText + "\nSubtotal: " + money(subtotal);
  document.getElementById("orderLink").href = "https://wa.me/918882066357?text=" + encodeURIComponent(message);
  const upi = new URLSearchParams({pa:"deepak.k357@ptaxis",pn:"DEEPAK KUMAR",am:subtotal.toFixed(2),cu:"INR",tn:"ELIXIRDEEP Order"});
  const payLink = document.getElementById("payUPI");
  if (payLink) {
    payLink.href = "upi://pay?" + upi.toString();
    payLink.textContent = cart.length ? "PAY NOW • " + money(subtotal) + " ↗" : "PAY NOW ↗";
    payLink.setAttribute("aria-disabled", cart.length ? "false" : "true");
    payLink.style.pointerEvents = cart.length ? "auto" : "none";
    payLink.style.opacity = cart.length ? "1" : ".5";
  }
}


const productGrid = document.getElementById("productGrid");
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function loadProducts(){
  try {
    const response = await fetch(API_BASE + "/api/products");
    if(!response.ok) throw new Error("Products unavailable");
    const data = await response.json();
    products.splice(0, products.length, ...(data.items || []));
    productGrid.innerHTML = products.map(product => {
      const rawDescription = String(product.description || "");
      const marker = rawDescription.match(/^\[\[category:(helmet|accessories|riding-gear|apparel)\]\]\s*/i);
      const explicitCategory = String(product.category || "").toLowerCase();
      const productName = String(product.name || "");
      const inferred = /helmet|helmat|helmets/i.test(productName) ? "helmet" : /jacket|glove|protect|riding gear/i.test(productName) ? "riding-gear" : /tee|shirt|apparel/i.test(productName) ? "apparel" : "accessories";
      const category = marker ? marker[1].toLowerCase() : (["helmet","accessories","riding-gear","apparel"].includes(explicitCategory) ? explicitCategory : inferred);
      const cleanDescription = rawDescription.replace(/^\[\[category:(helmet|accessories|riding-gear|apparel)\]\]\s*/i, "");
      const stock = Math.max(0, Number(product.stock) || 0);
      const image = product.image_url ? '<img src="' + escapeHTML(product.image_url) + '" alt="' + escapeHTML(product.name) + '" loading="lazy">' : '<div class="product-symbol">ED</div>';
      return '<article class="product-card reveal" data-category="' + category + '"><div class="product-visual">' + image + '</div><div class="product-info"><div><h3>' + escapeHTML(product.name) + '</h3><p>' + escapeHTML(cleanDescription || "ELIXIRDEEP riding essential") + '</p></div><strong>' + money(Number(product.price) || 0) + '</strong></div><button class="add-button" data-id="' + escapeHTML(product.id) + '" data-name="' + escapeHTML(product.name) + '" data-price="' + (Number(product.price) || 0) + '" ' + (stock < 1 ? "disabled" : "") + '>' + (stock < 1 ? "OUT OF STOCK" : "ADD TO BAG") + ' <span>＋</span></button></article>';
    }).join("") || '<p class="demo-note">New products coming soon. Please check back.</p>';
    const note = document.querySelector("#shop .demo-note");
    if(note) note.textContent = "Live catalogue and stock availability from ELIXIRDEEP.";
    const active = document.querySelector(".filter.active");
    applyFilter(active ? active.dataset.filter : "all");
    initRevealAnimations(); // Make dynamically loaded product cards visible.
  } catch(error) {
    productGrid.innerHTML = '<p class="demo-note">Store catalogue is temporarily unavailable. Please refresh in a moment.</p>';
  }
}
loadProducts();
setInterval(loadProducts, 60000);

const bikeSearch = document.getElementById("bikeSearch");
const bikeResult = document.getElementById("bikeResult");
const bikeButtons = [...document.querySelectorAll(".bike-tag")];
function selectBike(name){
  bikeButtons.forEach(button=>button.classList.toggle("selected",button.textContent===name));
  bikeResult.textContent = name + " selected. Browse the collection below and confirm part compatibility before ordering.";
}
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
