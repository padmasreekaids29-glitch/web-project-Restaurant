
/* OFFER BUTTON POPUP */
document.querySelector(".offer-btn").addEventListener("click", function () {
    alert("🎉 Congratulations! You got UP TO 50% OFF on selected menu items!");
});


/* IMAGE ZOOM EFFECT */
const images = document.querySelectorAll(".left img, .right img");

images.forEach(img => {
    img.addEventListener("mouseover", () => {
        img.style.transform = "scale(1.05)";
    });

    img.addEventListener("mouseout", () => {
        img.style.transform = "scale(1)";
    });
});


/* SCROLL ANIMATION */
const sections = document.querySelectorAll(".left, .center, .right");

window.addEventListener("scroll", () => {
    sections.forEach(section => {

        const position = section.getBoundingClientRect().top;
        const screenPosition = window.innerHeight / 1.3;

        if (position < screenPosition) {
            section.style.opacity = "1";
            section.style.transform = "translateY(0)";
            section.style.transition = "0.6s";
        }

    });
});

