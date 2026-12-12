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

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    const filter = button.dataset.filter;
    document.querySelectorAll(".product-card").forEach(card => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
});

function openCart(){body.classList.add("cart-open");drawer.setAttribute("aria-hidden","false");}
function closeCart(){body.classList.remove("cart-open");drawer.setAttribute("aria-hidden","true");}
document.getElementById("cartOpen").addEventListener("click",openCart);
document.getElementById("cartClose").addEventListener("click",closeCart);
document.getElementById("cartBackdrop").addEventListener("click",closeCart);

document.querySelectorAll(".add-button").forEach(button => {
  button.addEventListener("click", () => {
    const existing = cart.find(item => item.name === button.dataset.name);
    if(existing) existing.qty += 1;
    else cart.push({name:button.dataset.name,price:Number(button.dataset.price),qty:1});
    renderCart();
    openCart();
  });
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
  const orderText = cart.map(item=>`${item.name} x ${item.qty} — ${money(item.price*item.qty)}`).join("%0A");
  document.getElementById("orderLink").href = "mailto:hello@elixirdeep.com?subject=ELIXIRDEEP%20Order&body=" + encodeURIComponent("Hello ELIXIRDEEP,%0A%0AI would like to enquire about:%0A" + decodeURIComponent(orderText) + "%0A%0ASubtotal: " + money(subtotal));
}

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
