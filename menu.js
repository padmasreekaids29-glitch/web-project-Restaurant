let cart = JSON.parse(localStorage.getItem("cart")) || [];

const MENU_PRICES = {
  veg: 150,
  nonveg: 260,
  snacks: 90,
  desserts: 120,
  uncategorized: 120,
};

let currentCategory = "all";
let currentQuery = "";

function normalizeText(text){
return (text || "")
  .toString()
  .trim()
  .toLowerCase()
  .replace(/\s+/g," ");
}

function saveCart(){
localStorage.setItem("cart", JSON.stringify(cart));
}

function getItemQty(name){
let qty = 0;
for(let i=0;i<cart.length;i++){
if(cart[i] && cart[i].name === name) qty++;
}
return qty;
}

function updateCartCount(){
document.getElementById("cartCount").innerText = cart.length;
}

function updateQtyUIForName(name){
let cards = document.querySelectorAll(".menu-card[data-cart-name]");
cards.forEach(function(card){
if(card.dataset.cartName !== name) return;
updateQtyUIForCard(card);
});
}

function updateQtyUIForCard(card){
let cartName = card.dataset.cartName;
if(!cartName) return;

let qty = getItemQty(cartName);
let addBtn = card.querySelector("button.add-to-cart-btn");
let qtyWrap = card.querySelector(".qty-control");
let qtyValue = card.querySelector(".qty-value");

if(qtyValue) qtyValue.innerText = qty;

if(!addBtn || !qtyWrap) return;

if(qty > 0){
addBtn.style.display = "none";
qtyWrap.style.display = "flex";
}else{
addBtn.style.display = "inline-block";
qtyWrap.style.display = "none";
}
}

function applyDynamicPrices() {
  let cards = document.querySelectorAll(".menu-card");

  cards.forEach(function (card) {
    let nameEl = card.querySelector("h3");
    let priceEl = card.querySelector("p");
    let buttonEl = card.querySelector("button");

    if (!nameEl || !priceEl || !buttonEl) return;

    let displayName = nameEl.innerText.trim();
    let existingOnClick = buttonEl.getAttribute("onclick") || "";

    // Keep the original cart name (some items have different h3 vs addToCart name).
    let cartNameMatch = existingOnClick.match(/addToCart\('([^']*)',\s*\d+\s*\)/);
    let cartName = cartNameMatch ? cartNameMatch[1] : displayName;

    // Used by search (supports exact match on either heading or cartName).
    card.dataset.searchNames = [normalizeText(displayName), normalizeText(cartName)]
      .filter(Boolean)
      .join("||");

    let price = getMenuItemPrice(displayName, card);

    priceEl.innerHTML = "&#8377;" + price;

    card.dataset.cartName = cartName;
    card.dataset.cartPrice = price;

    // Build quantity UI ( - 1 + ) and keep "Add to Cart" when qty is 0.
    buttonEl.classList.add("add-to-cart-btn");
    buttonEl.removeAttribute("onclick");
    buttonEl.onclick = function () {
      addToCart(cartName, price, { showAlert: true });
      updateQtyUIForName(cartName);
    };

    let existingQty = card.querySelector(".qty-control");
    if(!existingQty){
      let qtyWrap = document.createElement("div");
      qtyWrap.className = "qty-control";

      let minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "qty-btn qty-minus";
      minusBtn.setAttribute("aria-label", "Decrease quantity");
      minusBtn.innerText = "−";
      minusBtn.onclick = function () {
        removeFromCart(cartName);
        updateQtyUIForName(cartName);
      };

      let qtyValue = document.createElement("span");
      qtyValue.className = "qty-value";
      qtyValue.innerText = "0";
      qtyValue.setAttribute("aria-live", "polite");

      let plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "qty-btn qty-plus";
      plusBtn.setAttribute("aria-label", "Increase quantity");
      plusBtn.innerText = "+";
      plusBtn.onclick = function () {
        addToCart(cartName, price, { showAlert: false });
        updateQtyUIForName(cartName);
      };

      qtyWrap.appendChild(minusBtn);
      qtyWrap.appendChild(qtyValue);
      qtyWrap.appendChild(plusBtn);

      // Insert after the "Add to Cart" button.
      buttonEl.insertAdjacentElement("afterend", qtyWrap);
    }

    updateQtyUIForCard(card);
  });
}

function getMenuItemPrice(name, card) {
  if (card.classList.contains("veg")) return MENU_PRICES.veg;
  if (card.classList.contains("nonveg")) return MENU_PRICES.nonveg;
  if (card.classList.contains("snacks")) return MENU_PRICES.snacks;
  if (card.classList.contains("desserts")) return MENU_PRICES.desserts;

  return MENU_PRICES.uncategorized;
}

function addToCart(name, price, options){
options = options || {};

cart.push({name:name, price:price});

saveCart();

updateCartCount();

if(options.showAlert){
alert(name + " added to cart!");
}

}

function removeFromCart(name){
let index = cart.findIndex(function(item){
return item && item.name === name;
});
if(index === -1) return;

cart.splice(index, 1);
saveCart();
updateCartCount();
}

applyDynamicPrices();
updateCartCount();

function filterMenu(category){
currentCategory = category;
applyFilters();

}

function applyFilters(){
let items = document.querySelectorAll(".menu-card");
let visibleCount = 0;
let anyExactMatch = false;

// First pass: detect if there is any exact match (within the selected category)
items.forEach(function(item){
let matchesCategory = (currentCategory === "all") || item.classList.contains(currentCategory);
if(!matchesCategory) return;

let searchNamesRaw = item.dataset.searchNames || "";
let searchNames = searchNamesRaw ? searchNamesRaw.split("||") : [];
let headingName = normalizeText(item.querySelector("h3") ? item.querySelector("h3").innerText : "");
if(headingName && searchNames.indexOf(headingName) === -1) searchNames.push(headingName);

if(currentQuery && searchNames.some(n => n === currentQuery)){
anyExactMatch = true;
}
});

items.forEach(function(item){
let searchNamesRaw = item.dataset.searchNames || "";
let searchNames = searchNamesRaw ? searchNamesRaw.split("||") : [];
let headingName = normalizeText(item.querySelector("h3") ? item.querySelector("h3").innerText : "");
if(headingName && searchNames.indexOf(headingName) === -1) searchNames.push(headingName);

let matchesCategory = (currentCategory === "all") || item.classList.contains(currentCategory);
let matchesQuery =
  !currentQuery ||
  (anyExactMatch
    ? searchNames.some(n => n === currentQuery) // exact wins if available
    : searchNames.some(n => n.includes(currentQuery))); // otherwise partial match
let show = matchesCategory && matchesQuery;

item.style.display = show ? "flex" : "none";
if(show) visibleCount++;
});

let meta = document.getElementById("searchMeta");
if(meta){
meta.innerText = currentQuery
  ? (anyExactMatch
    ? ("Exact match: " + visibleCount + " item(s) for \"" + currentQuery + "\"")
    : (visibleCount
      ? ("Matches: " + visibleCount + " item(s) for \"" + currentQuery + "\"")
      : ("No matches for \"" + currentQuery + "\"")))
  : (currentCategory === "all" ? "" : ("Showing: " + currentCategory));
}
}

// Setup search
let searchInput = document.getElementById("menuSearch");
let clearBtn = document.getElementById("menuClear");

function setQueryFromInput(){
currentQuery = normalizeText(searchInput ? searchInput.value : "");
applyFilters();
}

let searchTimer = null;
searchInput && searchInput.addEventListener("input", function(){
clearTimeout(searchTimer);
searchTimer = setTimeout(setQueryFromInput, 120);
});

clearBtn && clearBtn.addEventListener("click", function(){
if(searchInput) searchInput.value = "";
currentQuery = "";
applyFilters();
searchInput && searchInput.focus();
});

// Initial filter apply (keeps UI consistent)
applyFilters();


let buttons=document.querySelectorAll(".menu-buttons button");

buttons.forEach(btn=>{
btn.addEventListener("click",function(){

buttons.forEach(b=>b.classList.remove("active"));

this.classList.add("active");

});
});