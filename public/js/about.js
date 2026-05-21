/* Get Involved dropdown */
(function initInvolveDropdown() {
    const dropdown = document.querySelector(".nav-dropdown");
    if (!dropdown) return;

    const toggle = dropdown.querySelector(".nav-dropdown-toggle");

    toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        toggle.setAttribute("aria-expanded", isOpen);
    });

    document.addEventListener("click", function () {
        dropdown.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            dropdown.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
        }
    });
})();

const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

let currentSlide = 0;

function showSlide(index){

    slides.forEach(slide=>{
        slide.classList.remove("active");
    });

    dots.forEach(dot=>{
        dot.classList.remove("active-dot");
    });

    slides[index].classList.add("active");
    dots[index].classList.add("active-dot");
}

function nextSlide(){

    currentSlide++;

    if(currentSlide >= slides.length){
        currentSlide = 0;
    }

    showSlide(currentSlide);
}

setInterval(nextSlide,4000);

dots.forEach((dot,index)=>{

    dot.addEventListener("click",()=>{

        currentSlide = index;
        showSlide(currentSlide);

    });

});