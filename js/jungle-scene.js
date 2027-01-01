// Bewegende junglescène, gedeeld door de overzichtspagina en het proefprototype.
(() => {
  const imageWidth = 1749;
  const imageHeight = 980;
  const storageKey = "agora-jungle-motion";
  const layerPath = (name) => `backgrounds/jungle-layers/${name}.webp`;

  // Posities in pixels van de oorspronkelijke afbeelding: [x, y, breedte, hoogte].
  const sprites = [
    { name: "vine", plane: "mid", box: [573, 0, 202.5, 257.5], pivot: [670, 0], angle: 0.7, seconds: 9 },
    { name: "pendant", plane: "mid", box: [555.5, 235.5, 44, 214], pivot: [577, 243], angle: 2.5, seconds: 6 },
    { name: "leaf-green", plane: "far", box: [390, 697, 116.5, 79.5], pivot: [398, 768], angle: 1.8, seconds: 5 },
    { name: "leaf-yellow", plane: "far", box: [466, 657, 136.5, 51.5], pivot: [510, 702], angle: 1.8, seconds: 4.3 },
    { name: "plant-right", plane: "far", box: [956, 516, 173.5, 168.5], pivot: [1045, 688], angle: 1.1, seconds: 6.5 },
    { name: "leaf-dark", plane: "far", box: [1168, 630, 196.5, 57.5], pivot: [1345, 672], angle: 1.4, seconds: 7 },
    { name: "palm", plane: "near", box: [1589, 412, 160, 193.5], pivot: [1749, 545], angle: 1.3, seconds: 5.6 },
    { name: "leaf-bottom", plane: "near", box: [1334, 897, 213.5, 83], pivot: [1540, 980], angle: 1.2, seconds: 6 },
  ];

  // Landingsplekken: [laag, x, y, helling van het oppervlak in graden, gebied].
  const spots = [
    ["leaf-green", 450, 701, -2, "left"], ["leaf-green", 482, 708, 20, "left"],
    ["leaf-yellow", 558, 661, 0, "left"], ["leaf-yellow", 585, 667, 18, "left"], ["leaf-yellow", 497, 682, -4, "left"],
    ["plant-right", 990, 618, -18, "middle"], ["plant-right", 1055, 553, 38, "middle"],
    ["far", 1205, 592, -34, "middle"], ["far", 1232, 569, -38, "middle"],
    ["leaf-dark", 1238, 640, -12, "middle"], ["leaf-dark", 1275, 634, 3, "middle"], ["leaf-dark", 1322, 645, 18, "middle"],
    ["palm", 1655, 459, 3, "edge"], ["palm", 1668, 518, -10, "edge"], ["palm", 1636, 529, -24, "edge"], ["palm", 1652, 567, -28, "edge"],
    ["leaf-bottom", 1385, 911, -18, "bottom"], ["leaf-bottom", 1418, 904, 0, "bottom"], ["leaf-bottom", 1466, 915, 20, "bottom"],
  ];

  // spot verwijst naar de plek in de lijst hierboven waar het insect begint.
  const insects = [
    { type: "butterfly", spot: 0, size: 44, color: "#8c6a45", direction: 1 },
    { type: "dragonfly", spot: 2, size: 48, color: "#45685a", direction: -1 },
    { type: "butterfly", spot: 5, size: 38, color: "#77718a", direction: 1 },
    { type: "beetle", spot: 8, size: 30, color: "#465c48", direction: 1 },
    { type: "beetle", spot: 10, size: 32, color: "#6e4a34", direction: -1 },
    { type: "dragonfly", spot: 12, size: 62, color: "#4d6470", direction: -1 },
    { type: "butterfly", spot: 17, size: 46, color: "#8a8466", direction: -1 },
  ];

  // Alle insecten kijken naar rechts; de onderkant van de tekening is waar de pootjes staan.
  const legs = (joints) => `<path class="leg far" d="${joints}" transform="translate(5 0)"/><path class="leg" d="${joints}"/>`;
  const dragonflyWings = `<path d="M60 50C52 38 30 18 17 17c-5 3 8 22 41 35Z"/><path d="M55 51C40 40 20 32 7 35c-2 7 22 16 48 18Z"/><path class="vein" d="M59 50 20 20M55 52 11 37M40 34l-8 2M34 45l-12-1"/>`;
  const shapes = {
    butterfly: `${legs("M62 57 70 61 74 70h3M58 58 59 64 63 70h3M55 57 46 62 43 70h3")}<path class="body" d="M34 59c6-7 17-8 24-7 6 0 8 7 1 8-8 2-18 3-25-1Z"/><circle class="body" cx="66" cy="53" r="4.5"/><path class="feelers" d="M68 50C72 40 78 35 84 33M66 49C68 39 71 33 76 28"/><circle class="body" cx="84" cy="33" r="1.6"/><circle class="body" cx="76" cy="28" r="1.6"/><g class="wing"><path class="fore" d="M59 54C58 34 50 10 36 5c-9-1-10 7-6 18 5 14 16 25 29 31Z"/><path class="hind" d="M58 54C48 35 28 27 19 36c-7 9 1 17 12 19 10 2 20 1 27-1Z"/><path class="vein" d="M58 53 36 12M57 53 38 25M58 53 30 23M57 54 23 40M57 54 28 50"/><circle class="spot" cx="38" cy="16" r="2.5"/><circle class="spot" cx="27" cy="43" r="3"/></g>`,
    dragonfly: `<g transform="translate(5 -2) rotate(16 58 50)"><g class="wing far">${dragonflyWings}</g></g>${legs("M64 57 71 61 72 70h3M60 59 63 64 61 70h3M56 58 49 62 51 70h3")}<path class="body" d="M52 52C38 52 18 55 3 59v3c17-1 35-2 50-4Z"/><path class="segments" d="M42 53v6M32 54v6M23 55v5M14 57v4"/><ellipse class="body" cx="59" cy="54" rx="10" ry="6.5"/><circle class="body" cx="72" cy="53" r="5.5"/><circle class="eye" cx="74" cy="51.5" r="3.2"/><g class="wing">${dragonflyWings}</g>`,
    beetle: `${legs("M66 59 74 62 78 70h4M55 60 57 65 62 70h4M46 59 36 62 31 70h4")}<g class="buzz"><path d="M62 47C48 24 24 20 20 27s18 22 42 20Z"/></g><path class="body" d="M36 60h32c1 4-30 5-32 0Z"/><ellipse class="body" cx="73" cy="56" rx="7" ry="6.5"/><path class="feelers" d="M76 51c3-8 8-11 14-11M78 53c6-4 10-4 15-2"/><g class="elytra"><path class="shell" d="M33 60C34 43 49 38 59 42c7 3 11 10 11 18Z"/><path class="vein" d="M38 55c7-11 20-13 30-4"/></g>`,
  };

  const percent = (value, total) => `${(value / total) * 100}%`;
  const random = (min, max) => min + Math.random() * (max - min);

  const createElement = (tag, className) => {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  };

  const createImage = (name, className = "") => {
    const picture = createElement("img", className);
    picture.src = layerPath(name);
    picture.alt = "";
    return picture;
  };

  // De scène bestaat uit drie lagen die als eerste kinderen in host komen.
  function createJungleScene({ host, toggle, onToggleState }) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");
    const scene = createElement("div", "jungle jungle-scene");
    const insectLayer = createElement("div", "jungle jungle-insects");
    const canvas = createElement("canvas", "jungle jungle-fireflies");
    [scene, insectLayer, canvas].forEach((element) => {
      element.setAttribute("aria-hidden", "true");
      element.hidden = true;
    });
    const context = canvas.getContext("2d");
    const stage = createElement("div", "stage");
    const planes = Object.fromEntries(["far", "mid", "near"].map((name) => [name, createElement("div", "plane")]));
    planes.far.append(createImage("base", "layer"));
    planes.near.append(createImage("frame", "layer"));
    stage.append(planes.far, createElement("div", "mist"), planes.mid, planes.near);
    scene.append(stage, createElement("div", "scene-veil"));
    host.prepend(scene, insectLayer, canvas);

    const parts = { far: planes.far };
    sprites.forEach(({ name, plane, box: [x, y, w, h], pivot, angle, seconds }) => {
      const part = createElement("div", "sway");
      Object.assign(part.style, {
        left: percent(x, imageWidth), top: percent(y, imageHeight), width: percent(w, imageWidth), height: percent(h, imageHeight),
        transformOrigin: `${percent(pivot[0] - x, w)} ${percent(pivot[1] - y, h)}`,
        animationDuration: `${seconds * 1.4}s`,
      });
      part.style.setProperty("--angle", `${angle * 0.6}deg`);
      part.append(createImage(name));
      planes[plane].append(part);
      parts[name] = part;
    });

    // Onzichtbare ankers bewegen mee met blad en camera; de insecten volgen die.
    const perches = spots.map(([part, atX, atY, tilt, area]) => {
      const sprite = sprites.find((item) => item.name === part);
      const [x, y, w, h] = sprite ? sprite.box : [0, 0, imageWidth, imageHeight];
      const anchor = createElement("i", "anchor");
      anchor.style.left = percent(atX - x, w);
      anchor.style.top = percent(atY - y, h);
      parts[part].append(anchor);
      return { anchor, tilt, area, x: atX, y: atY };
    });

    const creatures = insects.map(({ type, spot, size, color, direction }, index) => {
      const element = createElement("div", `insect ${type}`);
      element.style.setProperty("--size", size);
      element.style.setProperty("--color", color);
      element.style.setProperty("--delay", `${-index * 3.1}s`);
      element.innerHTML = `<svg viewBox="0 0 100 70"><ellipse class="shadow" cx="54" cy="70" rx="24" ry="2.5"/>${shapes[type]}</svg>`;
      element.dataset.spot = spot;
      insectLayer.append(element);
      return { element, type, spot, direction };
    });

    let active = false;
    let choice = localStorage.getItem(storageKey);
    let frame = 0;
    let previousTime = 0;
    let width = 0;
    let height = 0;
    let fireflies = [];
    let flight = null;
    let nextFlightIn = 5;
    const pointer = { x: 0, y: 0 };
    const camera = { x: 0, y: 0, depth: 0 };
    // Zonder eigen keuze volgt de beweging de systeeminstelling "minder beweging".
    const isMoving = () => (choice ? choice === "playing" : !reducedMotion.matches);
    // Op kleine schermen blijven de insecten zitten, voor meer rust.
    const isSmall = () => window.innerWidth < 760;

    function putInsect({ element }, x, y, tilt, direction) {
      element.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg) scaleX(${direction}) translate(-55%, -100%)`;
    }

    function perchPosition(index) {
      const origin = insectLayer.getBoundingClientRect();
      const box = perches[index].anchor.getBoundingClientRect();
      return { x: box.left - origin.left, y: box.top - origin.top, tilt: perches[index].tilt };
    }

    function placeInsects() {
      creatures.filter((creature) => creature !== flight?.creature).forEach((creature) => {
        const { x, y, tilt } = perchPosition(creature.spot);
        putInsect(creature, x, y, tilt, creature.direction);
      });
    }

    function drawFireflies(time) {
      context.clearRect(0, 0, width, height);
      fireflies.forEach((fly) => {
        const x = fly.x + Math.sin(time * fly.speed + fly.phase) * 30;
        const y = fly.y + Math.cos(time * fly.speed * 0.8 + fly.phase) * 22;
        context.globalAlpha = 0.45 + Math.sin(time * 1.3 + fly.phase) * 0.3;
        context.fillStyle = "#e8ff9a";
        context.shadowColor = "#d8ff6a";
        context.shadowBlur = 12;
        context.beginPath();
        context.arc(x, y, 2.2, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;
    }

    function resize() {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      if (!nextWidth || !nextHeight) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = nextWidth;
      height = nextHeight;
      canvas.width = width * scale;
      canvas.height = height * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      fireflies = Array.from({ length: isSmall() ? 10 : 22 }, () => ({
        x: random(0, width), y: random(height * 0.15, height), phase: random(0, 6.3), speed: random(0.15, 0.5),
      }));
      if (!isMoving()) drawFireflies(0);
      placeInsects();
    }

    function land() {
      if (!flight) return;
      const { creature, to } = flight;
      creature.element.classList.remove("flying");
      creature.spot = to;
      creature.element.dataset.spot = to;
      flight = null;
      nextFlightIn = random(9, 16);
    }

    const isVisible = ({ x, y }) => x > 0 && x < width && y > 0 && y < height;

    // Vrije plekken in hetzelfde gebied, niet vlak naast een ander insect.
    function freeSpots(creature) {
      const { area } = perches[creature.spot];
      return perches.map((perch, index) => index).filter((index) => index !== creature.spot && perches[index].area === area
        && creatures.every((other) => other === creature
          || Math.hypot(perches[other.spot].x - perches[index].x, perches[other.spot].y - perches[index].y) > 35));
    }

    // Eén insect tegelijk vliegt op en landt op een andere plek in de buurt.
    function flyInsect(seconds) {
      if (!flight) {
        nextFlightIn -= seconds;
        if (nextFlightIn > 0 || isSmall()) return;
        const ready = creatures.filter((creature) => isVisible(perchPosition(creature.spot)) && freeSpots(creature).length);
        if (!ready.length) return;
        const creature = ready[Math.floor(Math.random() * ready.length)];
        const options = freeSpots(creature);
        const to = options[Math.floor(Math.random() * options.length)];
        creature.direction = perches[to].x >= perches[creature.spot].x ? 1 : -1;
        creature.element.classList.add("flying");
        const durations = { butterfly: 4.5, dragonfly: 3.2, beetle: 2.8 };
        flight = { creature, to, age: 0, duration: durations[creature.type] };
      }
      flight.age += seconds;
      const progress = flight.age / flight.duration;
      if (progress >= 1) {
        land();
        return;
      }
      const { creature, to } = flight;
      const start = perchPosition(creature.spot);
      const end = perchPosition(to);
      const unit = Math.max(width / imageWidth, height / imageHeight);
      const lift = Math.sin(progress * Math.PI);
      const smooth = (value) => value * value * (3 - 2 * value);
      // Een libel schiet weg, hangt even stil en schiet dan door.
      const along = creature.type !== "dragonfly" ? smooth(progress)
        : progress < 0.4 ? smooth(progress / 0.4) * 0.55
          : progress < 0.65 ? 0.55
            : 0.55 + smooth((progress - 0.65) / 0.35) * 0.45;
      const flutter = creature.type === "butterfly" ? Math.sin(progress * Math.PI * 14) * 7 : 0;
      const x = start.x + (end.x - start.x) * along;
      const y = start.y + (end.y - start.y) * along + (flutter - 55) * lift * unit;
      putInsect(creature, x, y, start.tilt * (1 - progress) + end.tilt * progress - (lift * 8 * creature.direction), creature.direction);
    }

    // De voorgrond beweegt en groeit meer dan de achtergrond; dat geeft diepte.
    function moveCamera(ease) {
      const moving = isMoving();
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const depth = moving && range > 0 ? Math.min(window.scrollY / range, 1) : 0;
      camera.depth += (depth - camera.depth) * ease;
      camera.x += ((moving ? pointer.x : 0) - camera.x) * ease;
      camera.y += ((moving ? pointer.y : 0) - camera.y) * ease;
      [["far", 1.02, 0.05, -3], ["mid", 1.025, 0.09, -7], ["near", 1.04, 0.14, -14]].forEach(([name, scale, zoom, shift]) => {
        planes[name].style.transform = `translate(${camera.x * shift}px, ${camera.y * shift * 0.5}px) scale(${scale + camera.depth * zoom})`;
      });
    }

    function animate(timestamp) {
      const seconds = Math.max(0, Math.min((timestamp - previousTime) / 1000, 0.05));
      previousTime = timestamp;
      drawFireflies(timestamp / 1000);
      moveCamera(0.06);
      flyInsect(seconds);
      placeInsects();
      frame = requestAnimationFrame(animate);
    }

    function apply() {
      cancelAnimationFrame(frame);
      const running = active && isMoving();
      [scene, insectLayer].forEach((element) => element.classList.toggle("moving", running));
      if (toggle) {
        toggle.hidden = !active;
        onToggleState?.(toggle, isMoving());
      }
      if (running) {
        previousTime = performance.now();
        frame = requestAnimationFrame(animate);
      } else if (active) {
        land();
        moveCamera(1);
        drawFireflies(0);
        placeInsects();
      }
    }

    function setActive(value) {
      if (value === active) return;
      active = value;
      [scene, insectLayer, canvas].forEach((element) => { element.hidden = !active; });
      if (active) resize();
      apply();
    }

    toggle?.addEventListener("click", () => {
      choice = isMoving() ? "paused" : "playing";
      localStorage.setItem(storageKey, choice);
      apply();
    });
    reducedMotion.addEventListener("change", apply);
    window.addEventListener("pointermove", (event) => {
      if (!finePointer.matches) return;
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    }, { passive: true });
    new ResizeObserver(resize).observe(canvas);

    return { setActive };
  }

  window.createJungleScene = createJungleScene;

  // Kaarten onder de vouw schuiven één keer naar binnen tijdens het scrollen.
  function createCardReveals(container) {
    const seen = new Set();
    let enabled = false;
    let sequenceRoot = container.querySelector(".checkin-first-sequence");
    const show = (element) => element.classList.remove("jungle-waiting", "from-left", "from-right");
    let scrollFrame = 0;

    const revealOnScroll = () => {
      scrollFrame = 0;
      if (!enabled || !sequenceRoot || window.scrollY < 32) return;
      const threshold = window.innerHeight * 0.72;
      const chapters = [...sequenceRoot.querySelectorAll("[data-overview-step]")]
        .filter((chapter) => Number(chapter.dataset.overviewStep) > 1);
      for (const chapter of chapters) {
        const step = chapter.dataset.overviewStep;
        if (seen.has(step)) continue;
        if (chapter.getBoundingClientRect().top > threshold) break;
        seen.add(step);
        show(chapter);
        chapter.classList.add("jungle-reveal");
        sequenceRoot.querySelectorAll(`[data-overview-gate="${step}"]`).forEach(show);
      }
    };

    function prepare() {
      sequenceRoot = container.querySelector(".checkin-first-sequence");
      if (!sequenceRoot) return;
      sequenceRoot.classList.toggle("checkin-sequence-ready", enabled);
      sequenceRoot.querySelectorAll("[data-overview-step]").forEach((chapter) => {
        if (!enabled || chapter.dataset.overviewStep === "1" || seen.has(chapter.dataset.overviewStep)) {
          show(chapter);
          return;
        }
        chapter.classList.add("jungle-reveal", "jungle-waiting", "from-right");
      });
      sequenceRoot.querySelectorAll("[data-overview-gate]").forEach((gate) => {
        if (!enabled || seen.has(gate.dataset.overviewGate)) show(gate);
        else gate.classList.add("jungle-reveal", "jungle-waiting");
      });
      revealOnScroll();
    }

    new MutationObserver(prepare).observe(container, { childList: true });
    window.addEventListener("agora-overview-reset-sequence", () => {
      seen.clear();
      window.scrollTo({ top: 0, behavior: "auto" });
      prepare();
    });
    window.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(revealOnScroll);
    }, { passive: true });
    return {
      update(active, playing) {
        if (!active) seen.clear();
        enabled = active;
        prepare();
      },
    };
  }

  // Op de website: alleen op Overzicht en alleen met de achtergrond Jungle.
  const mainArea = document.querySelector(".main-area");
  if (!mainArea) return;
  const preview = new Image();
  preview.addEventListener("load", () => {
    const reveals = createCardReveals(document.querySelector("#app"));
    let active = false;
    let overviewActive = false;
    const scene = createJungleScene({
      host: mainArea,
      toggle: document.querySelector("#jungleMotionToggle"),
      onToggleState(button, playing) {
        const label = playing ? "Beweging in achtergrond pauzeren" : "Beweging in achtergrond starten";
        button.textContent = playing ? "❚❚" : "▶";
        button.setAttribute("aria-label", label);
        button.title = label;
        reveals.update(overviewActive, playing);
      },
    });
    const update = () => {
      overviewActive = mainArea.classList.contains("overview-active");
      active = overviewActive
        && document.documentElement.style.getPropertyValue("--overview-background-url").includes("Jungle.jpg");
      // De bovenbalk schuift op Overzicht mee; de jungle vult dan ook die strook.
      mainArea.classList.toggle("jungle-active", active);
      scene.setActive(active);
      reveals.update(overviewActive);
    };
    const observer = new MutationObserver(update);
    observer.observe(mainArea, { attributes: true, attributeFilter: ["class"] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    update();
  });
  preview.src = layerPath("base");
})();
