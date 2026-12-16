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
  document.getElementById("orderLink").href = "https://wa.me/918882063657?text=" + encodeURIComponent(message);
  const payLink = document.getElementById("payNowLink");
  if (payLink) {
    const upi = new URLSearchParams({pa:"deepak.k357@ptaxis",pn:"DEEPAK KUMAR",am:subtotal.toFixed(2),cu:"INR",tn:"ELIXIRDEEP Order"});
    const query = upi.toString();
    const apps = [
      ["payPhonePe","phonepe://pay?","PHONEPE"],
      ["payGPay","gpay://upi/pay?","GOOGLE PAY"],
      ["payPaytm","paytmmp://upi/pay?","PAYTM"]
    ];
    apps.forEach(([id,scheme,label]) => {
      const link = document.getElementById(id);
      if (!link) return;
      link.href = scheme + query;
      link.textContent = cart.length ? "PAY " + money(subtotal) + " WITH " + label + " ↗" : "PAY WITH " + label + " ↗";
      link.setAttribute("aria-disabled", cart.length ? "false" : "true");
      link.style.pointerEvents = cart.length ? "auto" : "none";
      link.style.opacity = cart.length ? "1" : ".5";
    });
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
      const category = ["safety","accessories","apparel"].includes(String(product.category || "").toLowerCase()) ? String(product.category).toLowerCase() : "accessories";
      const stock = Math.max(0, Number(product.stock) || 0);
      const image = product.image_url ? '<img src="' + escapeHTML(product.image_url) + '" alt="' + escapeHTML(product.name) + '" loading="lazy">' : '<div class="product-symbol">ED</div>';
      return '<article class="product-card" data-category="' + category + '"><div class="product-visual">' + image + '</div><div class="product-info"><div><h3>' + escapeHTML(product.name) + '</h3><p>' + escapeHTML(product.description || "ELIXIRDEEP riding essential") + '</p></div><strong>' + money(Number(product.price) || 0) + '</strong></div><button class="add-button" data-id="' + escapeHTML(product.id) + '" data-name="' + escapeHTML(product.name) + '" data-price="' + (Number(product.price) || 0) + '" ' + (stock < 1 ? "disabled" : "") + '>' + (stock < 1 ? "OUT OF STOCK" : "ADD TO BAG") + ' <span>＋</span></button></article>';
    }).join("") || '<p class="demo-note">New products coming soon. Please check back.</p>';
    const note = document.querySelector("#shop .demo-note");
    if(note) note.textContent = "Live catalogue and stock availability from ELIXIRDEEP.";
    const active = document.querySelector(".filter.active");
    applyFilter(active ? active.dataset.filter : "all");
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
