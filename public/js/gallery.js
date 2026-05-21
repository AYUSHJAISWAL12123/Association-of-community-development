const cards = document.querySelectorAll(".gallery-card");
const buttons = document.querySelectorAll(".filter-btn");
const lightbox = document.querySelector("#lightbox");
const closeButton = document.querySelector(".lightbox-close");

function filterCards(filter) {
  cards.forEach((card) => {
    const shouldShow = filter === "all" || card.dataset.category === filter;
    card.classList.toggle("hidden", !shouldShow);
  });
}

function openLightbox(card) {
  document.querySelector("#lightboxImg").src = card.dataset.image;
  document.querySelector("#lightboxImg").alt = card.dataset.title;
  document.querySelector("#lightboxTag").textContent = card.dataset.label;
  document.querySelector("#lightboxTitle").textContent = card.dataset.title;
  document.querySelector("#lightboxText").textContent = card.dataset.text;

  if (typeof lightbox.showModal === "function") {
    lightbox.showModal();
  }
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    buttons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    filterCards(button.dataset.filter);
  });
});

cards.forEach((card) => {
  card.addEventListener("click", () => openLightbox(card));
});

closeButton.addEventListener("click", () => lightbox.close());

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    lightbox.close();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && lightbox.open) {
    lightbox.close();
  }
});