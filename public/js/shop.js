// Live search for the shop page: hides cards that don't match what you type.
const searchInput = document.getElementById("product-search");
const cards = document.querySelectorAll(".product-grid .product-card");
const resultCount = document.getElementById("result-count");
const emptyState = document.getElementById("empty-state");

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim().toLowerCase();
  let shown = 0;

  cards.forEach((card) => {
    const matches = card.dataset.search.includes(query);
    card.hidden = !matches;
    if (matches) shown++;
  });

  resultCount.textContent = `Showing ${shown} instrument${shown === 1 ? "" : "s"}`;
  emptyState.hidden = shown > 0;
});
