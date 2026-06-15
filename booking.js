
function setTimeLimitsForDate(){
  const dateEl = document.getElementById("bookingDate");
  const timeEl = document.getElementById("bookingTime");
  if(!dateEl || !timeEl) return;

  if(!dateEl.value){
    timeEl.removeAttribute("min");
    timeEl.removeAttribute("max");
    return;
  }

  const d = new Date(dateEl.value + "T00:00:00");
  const day = d.getDay(); // 0=Sun..6=Sat
  const isWeekend = (day === 0 || day === 6);

  timeEl.min = isWeekend ? "09:00" : "10:00";
  timeEl.max = isWeekend ? "23:00" : "22:00";
}

function bookTable(event){
event.preventDefault();

  const dateEl = document.getElementById("bookingDate");
  const timeEl = document.getElementById("bookingTime");
  if(dateEl && timeEl){
    setTimeLimitsForDate();
    const t = (timeEl.value || "").trim();
    if(t && timeEl.min && timeEl.max && (t < timeEl.min || t > timeEl.max)){
      alert("Please choose a time within opening hours.");
      timeEl.focus();
      return;
    }
  }

document.getElementById("successMsg").innerText =
"🎉 Your table has been successfully booked! We look forward to serving you.";

event.target.reset();
  setTimeLimitsForDate();
}

document.getElementById("bookingDate") && document.getElementById("bookingDate").addEventListener("change", setTimeLimitsForDate);
setTimeLimitsForDate();