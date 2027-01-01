(() => {
  const toggle = document.getElementById("motionToggle");
  const main = document.getElementById("main");

  createJungleScene({
    host: document.body,
    toggle,
    onToggleState(button, playing) {
      button.textContent = playing ? "Pauzeer beweging" : "Start beweging";
      main.classList.toggle("motion", playing);
    },
  }).setActive(true);

  // Elk blok verschijnt één keer en blijft daarna staan.
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));

  document.getElementById("checkinForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const mood = new FormData(event.target).get("mood");
    document.getElementById("checkinStatus").textContent = `Je koos "${mood}". In dit proefprototype wordt niets opgeslagen.`;
  });
})();
