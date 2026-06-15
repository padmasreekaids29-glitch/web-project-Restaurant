function readCart(){
  try{
    return JSON.parse(localStorage.getItem("cart")) || [];
  }catch(e){
    return [];
  }
}

function escapeHTML(text){
  return (text || "")
    .toString()
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/\"/g,"&quot;")
    .replace(/'/g,"&#39;");
}

function formatINR(value){
  return Math.round(Number(value) || 0).toString();
}

const COUPONS = {
  SAVE10: { type: "percent", value: 10, minSubtotal: 0 }, // 10% off
  FLAT50: { type: "flat", value: 50, minSubtotal: 0 },   // ₹50 off
  WELCOME20: { type: "percent", value: 20, minSubtotal: 0 }, // 20% off
};

let appliedCoupon = null; // { code, type, value, minSubtotal }
let upiQrImageDataUrl = ""; // stored in localStorage as data URL

function loadUpiQr(){
  try{
    upiQrImageDataUrl = localStorage.getItem("upiQrImage") || "";
  }catch(e){
    upiQrImageDataUrl = "";
  }
}

function saveUpiQr(){
  try{
    if(upiQrImageDataUrl){
      localStorage.setItem("upiQrImage", upiQrImageDataUrl);
    }else{
      localStorage.removeItem("upiQrImage");
    }
  }catch(e){
    // ignore storage errors
  }
}

function renderUpiQr(){
  let img = document.getElementById("upiQrImg");
  let placeholder = document.getElementById("qrPlaceholder");
  let removeBtn = document.getElementById("removeQrBtn");

  if(!img || !placeholder) return;

  if(upiQrImageDataUrl){
    img.src = upiQrImageDataUrl;
    img.hidden = false;
    placeholder.hidden = true;
    removeBtn && (removeBtn.disabled = false);
  }else{
    img.src = "";
    img.hidden = true;
    placeholder.hidden = false;
    removeBtn && (removeBtn.disabled = true);
  }
}

function loadCoupon(){
  try{
    let raw = localStorage.getItem("appliedCoupon");
    appliedCoupon = raw ? JSON.parse(raw) : null;
  }catch(e){
    appliedCoupon = null;
  }
}

function saveCoupon(){
  try{
    if(appliedCoupon){
      localStorage.setItem("appliedCoupon", JSON.stringify(appliedCoupon));
    }else{
      localStorage.removeItem("appliedCoupon");
    }
  }catch(e){
    // ignore storage errors
  }
}

function computeDiscount(subtotal){
  if(!appliedCoupon) return 0;

  if(appliedCoupon.type === "flat"){
    return Math.min(Number(appliedCoupon.value) || 0, subtotal);
  }

  if(appliedCoupon.type === "percent"){
    let pct = Number(appliedCoupon.value) || 0;
    let amount = Math.round((subtotal * pct) / 100);
    return Math.min(amount, subtotal);
  }

  return 0;
}

function aggregateCart(cart){
  let map = new Map();
  let totalAmount = 0;

  cart.forEach(function(item){
    if(!item) return;
    let name = item.name;
    let price = Number(item.price) || 0;
    totalAmount += price;

    let key = (name || "") + "||" + price;
    let existing = map.get(key);
    if(existing){
      existing.qty += 1;
    }else{
      map.set(key, { name: name, price: price, qty: 1 });
    }
  });

  let rows = Array.from(map.values())
    .sort(function(a,b){ return (a.name || "").localeCompare((b.name || "")); })
    .map(function(r){ return Object.assign(r, { subtotal: r.qty * r.price }); });

  return { rows: rows, totalQty: cart.length, totalAmount: totalAmount };
}

function getSelectedMethod(){
  let el = document.querySelector('input[name="payMethod"]:checked');
  return el ? el.value : "upi";
}

function setMethodUI(){
  let method = getSelectedMethod();
  document.querySelectorAll(".method-panel").forEach(function(panel){
    panel.hidden = panel.getAttribute("data-method") !== method;
  });

  let payBtn = document.getElementById("payBtn");
  if(payBtn){
    payBtn.innerText = (method === "cod") ? "Place Order" : "Pay Now";
  }

  // Toggle required fields based on selected method
  let upiIdEl = document.getElementById("upiId");
  let cardNumberEl = document.getElementById("cardNumber");
  let cardExpiryEl = document.getElementById("cardExpiry");
  let cardCvvEl = document.getElementById("cardCvv");

  if(upiIdEl) upiIdEl.required = (method === "upi");
  if(cardNumberEl) cardNumberEl.required = (method === "card");
  if(cardExpiryEl) cardExpiryEl.required = (method === "card");
  if(cardCvvEl) cardCvvEl.required = (method === "card");

  let hint = document.getElementById("payHint");
  if(hint){
    hint.innerText =
      (method === "cod")
        ? "Cash on Delivery: pay when the order is delivered."
        : (method === "upi")
          ? "UPI: enter your UPI ID (name@bank) and click Pay Now."
          : "Card: enter card details and click Pay Now.";
  }

  // Show QR box only for UPI
  let qrBox = document.getElementById("upiQrBox");
  if(qrBox){
    qrBox.hidden = (method !== "upi");
  }
}

function renderSummary(){
  let cart = readCart();
  let agg = aggregateCart(cart);
  let subtotal = agg.totalAmount;
  let discount = computeDiscount(subtotal);
  let payable = Math.max(0, subtotal - discount);

  let cartCountEl = document.getElementById("cartCount");
  if(cartCountEl) cartCountEl.innerText = agg.totalQty;

  let emptyEl = document.getElementById("cartEmpty");
  let itemsEl = document.getElementById("cartItems");

  if(agg.totalQty === 0){
    emptyEl && (emptyEl.hidden = false);
    itemsEl && (itemsEl.innerHTML = "");
  }else{
    emptyEl && (emptyEl.hidden = true);
  }

  if(itemsEl){
    itemsEl.innerHTML = agg.rows.map(function(row){
      let safeName = escapeHTML(row.name || "");
      return `
        <div class="cart-row">
          <div class="row-left">
            <div class="item-name">${safeName}</div>
            <div class="item-meta">₹${formatINR(row.price)} × ${row.qty}</div>
          </div>
          <div class="row-right">₹${formatINR(row.subtotal)}</div>
        </div>
      `;
    }).join("");
  }

  document.getElementById("totalQty").innerText = agg.totalQty;
  document.getElementById("totalAmount").innerText = formatINR(subtotal);

  let subtotalEl = document.getElementById("subtotalAmount");
  let discountEl = document.getElementById("discountAmount");
  let payableEl = document.getElementById("payableAmount");
  if(subtotalEl) subtotalEl.innerText = formatINR(subtotal);
  if(discountEl) discountEl.innerText = formatINR(discount);
  if(payableEl) payableEl.innerText = formatINR(payable);

  // Coupon UI state
  let couponInput = document.getElementById("couponCode");
  let couponBtn = document.getElementById("applyCouponBtn");
  let couponMsg = document.getElementById("couponMsg");
  if(couponInput){
    couponInput.disabled = (agg.totalQty === 0);
    if(appliedCoupon && !couponInput.value){
      couponInput.value = appliedCoupon.code || "";
    }
  }
  if(couponBtn){
    couponBtn.disabled = (agg.totalQty === 0);
  }

  if(couponMsg){
    if(!appliedCoupon){
      couponMsg.innerText = "";
    }else{
      couponMsg.innerText = "Coupon applied: " + appliedCoupon.code + " (Discount ₹" + formatINR(discount) + ").";
    }
  }
}

function applyCoupon(){
  let input = document.getElementById("couponCode");
  let msg = document.getElementById("couponMsg");
  let code = (input ? input.value : "").trim().toUpperCase();

  if(!code){
    appliedCoupon = null;
    saveCoupon();
    msg && (msg.innerText = "Coupon removed.");
    renderSummary();
    return;
  }

  let coupon = COUPONS[code];
  if(!coupon){
    appliedCoupon = null;
    saveCoupon();
    msg && (msg.innerText = "Invalid coupon code.");
    renderSummary();
    return;
  }

  appliedCoupon = { code: code, type: coupon.type, value: coupon.value, minSubtotal: coupon.minSubtotal };
  saveCoupon();
  renderSummary();
}

/* PAYMENT FUNCTION */
function payNow(event){
event.preventDefault();

  let cart = readCart();
  if(cart.length === 0){
    alert("Your cart is empty!");
    return;
  }

  let method = getSelectedMethod();

  // Basic validations
  let upiId = (document.getElementById("upiId").value || "").trim();
  let cardNumber = (document.getElementById("cardNumber").value || "").trim();
  let cardExpiry = (document.getElementById("cardExpiry").value || "").trim();
  let cardCvv = (document.getElementById("cardCvv").value || "").trim();

  if(method === "upi"){
    let upiOk = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId);
    if(!upiOk){
      alert("Please enter a valid UPI ID (example@bank).");
      return;
    }
  }

  if(method === "card"){
    let digits = cardNumber.replace(/\D/g,"");
    if(digits.length < 12 || digits.length > 19){
      alert("Please enter a valid card number.");
      return;
    }
    if(!/^(0[1-9]|1[0-2])\/[0-9]{2}$/.test(cardExpiry)){
      alert("Please enter expiry in MM/YY format.");
      return;
    }
    if(!/^[0-9]{3,4}$/.test(cardCvv)){
      alert("Please enter a valid CVV.");
      return;
    }
  }

  // Create an order (frontend demo - no real payment gateway)
  let fullName = (document.getElementById("fullName").value || "").trim();
  let email = (document.getElementById("email").value || "").trim();
  let phone = (document.getElementById("phone").value || "").trim();
  let address = (document.getElementById("address").value || "").trim();

  let agg = aggregateCart(cart);
  let subtotal = agg.totalAmount;
  let discount = computeDiscount(subtotal);
  let payable = Math.max(0, subtotal - discount);
  let orderId = "DB-" + Date.now().toString(36).toUpperCase();
  let order = {
    id: orderId,
    createdAt: new Date().toISOString(),
    method: method,
    customer: { fullName: fullName, email: email, phone: phone, address: address },
    totals: { qty: agg.totalQty, subtotal: subtotal, discount: discount, payable: payable },
    items: agg.rows,
    coupon: appliedCoupon,
    status: (method === "cod") ? "PLACED" : "PAID",
  };

  try{
    localStorage.setItem("lastOrder", JSON.stringify(order));
    let orders = JSON.parse(localStorage.getItem("orders") || "[]");
    if(!Array.isArray(orders)) orders = [];
    orders.unshift(order);
    localStorage.setItem("orders", JSON.stringify(orders));
  }catch(e){
    // ignore storage errors
  }

  localStorage.removeItem("cart");
  localStorage.removeItem("appliedCoupon");
  appliedCoupon = null;

document.getElementById("successMessage").innerText =
  (method === "cod"
    ? ("Order placed! Order ID: " + orderId + " (Cash on Delivery).")
    : ("Payment successful! Order ID: " + orderId));

  alert(
    (method === "cod")
      ? ("Order placed!\\nOrder ID: " + orderId + "\\nPayment: Cash on Delivery")
      : ("Payment successful!\\nOrder ID: " + orderId)
  );

  let form = document.getElementById("paymentForm");
  form && (form.querySelectorAll("input, button").forEach(function(el){ el.disabled = true; }));

  renderSummary();

  window.location.href = "Success.html";

}

document.querySelectorAll('input[name="payMethod"]').forEach(function(r){
  r.addEventListener("change", setMethodUI);
});

let applyCouponBtn = document.getElementById("applyCouponBtn");
applyCouponBtn && applyCouponBtn.addEventListener("click", applyCoupon);

let couponInput = document.getElementById("couponCode");
couponInput && couponInput.addEventListener("keydown", function(e){
  if(e.key === "Enter"){
    e.preventDefault();
    applyCoupon();
  }
});

setMethodUI();
loadCoupon();
loadUpiQr();
renderUpiQr();
renderSummary();

let upiQrUpload = document.getElementById("upiQrUpload");
let qrMsg = document.getElementById("qrMsg");
upiQrUpload && upiQrUpload.addEventListener("change", function(){
  let file = upiQrUpload.files && upiQrUpload.files[0];
  if(!file) return;

  // simple size guard for localStorage (data URL can be big)
  if(file.size > 800 * 1024){
    qrMsg && (qrMsg.innerText = "Image too large. Please upload under 800KB.");
    upiQrUpload.value = "";
    return;
  }

  let reader = new FileReader();
  reader.onload = function(){
    upiQrImageDataUrl = String(reader.result || "");
    saveUpiQr();
    renderUpiQr();
    qrMsg && (qrMsg.innerText = "QR uploaded successfully.");
  };
  reader.onerror = function(){
    qrMsg && (qrMsg.innerText = "Failed to read image. Try again.");
  };
  reader.readAsDataURL(file);
});

let removeQrBtn = document.getElementById("removeQrBtn");
removeQrBtn && removeQrBtn.addEventListener("click", function(){
  upiQrImageDataUrl = "";
  saveUpiQr();
  renderUpiQr();
  qrMsg && (qrMsg.innerText = "QR removed.");
  let input = document.getElementById("upiQrUpload");
  if(input) input.value = "";
});