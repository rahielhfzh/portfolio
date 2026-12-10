// The certificates page viewer: opening a certificate grows it from its
// card into a full-screen dialog, with previous/next and keyboard
// navigation. Reads the list from the page's #cert-data JSON.

type Cert = {
  title: string;
  url?: string;
  issuer: string;
  full: string;
  ratio: string;
};

const dialog = document.querySelector<HTMLDialogElement>(".viewer");
const dataEl = document.getElementById("cert-data");

if (dialog && dataEl && typeof dialog.showModal === "function") {
  const certs: Cert[] = JSON.parse(dataEl.textContent || "[]");
  const img = dialog.querySelector<HTMLImageElement>(".viewer-img")!;
  const title = dialog.querySelector<HTMLElement>(".viewer-title")!;
  const verify = dialog.querySelector<HTMLAnchorElement>(".viewer-verify")!;
  const issuer = dialog.querySelector<HTMLElement>(".viewer-issuer")!;
  const count = dialog.querySelector<HTMLElement>(".viewer-count")!;
  const figure = dialog.querySelector<HTMLElement>(".viewer-figure")!;
  const thumbs =
    document.querySelectorAll<HTMLImageElement>(".cert-frame img");
  const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  let current = 0;
  let opener: HTMLElement | null = null;
  let closing = false;

  const onScreen = (r?: DOMRect) =>
    !!r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;

  // The box the picture actually fills inside the (contain-fit) image.
  const picture = () => {
    const box = img.getBoundingClientRect();
    const [w, h] = certs[current].ratio.split("/").map(Number);
    const ratio = w / h;
    const pw = Math.min(box.width, box.height * ratio);
    const ph = pw / ratio;
    return new DOMRect(
      box.left + (box.width - pw) / 2,
      box.top + (box.height - ph) / 2,
      pw,
      ph,
    );
  };

  const fly = (card: DOMRect, big: DOMRect, src: string, back: boolean) => {
    const ghost = document.createElement("img");
    ghost.className = "viewer-ghost";
    ghost.alt = "";
    ghost.src = src;
    Object.assign(ghost.style, {
      left: `${big.left}px`,
      top: `${big.top}px`,
      width: `${big.width}px`,
      height: `${big.height}px`,
    });
    dialog.append(ghost);
    const small = `translate(${card.left - big.left}px, ${card.top - big.top}px) scale(${card.width / big.width}, ${card.height / big.height})`;
    const frames = [{ transform: small }, { transform: "none" }];
    if (back) frames.reverse();
    const done = () => ghost.remove();
    return ghost
      .animate(frames, { duration: back ? 360 : 460, easing: EASE })
      .finished.then(done, done);
  };

  const show = (i: number) => {
    current = (i + certs.length) % certs.length;
    const c = certs[current];
    const thumb = thumbs[current];
    dialog.classList.add("is-loading");
    img.onload = () => dialog.classList.remove("is-loading");
    img.style.aspectRatio = c.ratio;
    // The card's picture is already loaded: show it at once, then sharpen.
    const quick = thumb && thumb.complete ? thumb.currentSrc : "";
    img.src = quick || c.full;
    if (quick) {
      const full = new Image();
      full.src = c.full;
      full
        .decode()
        .then(() => {
          if (certs[current] === c) img.src = c.full;
        })
        .catch(() => {});
    }
    img.alt = `Certificate: ${c.title}`;
    title.textContent = c.title;
    if (c.url) verify.href = c.url;
    else verify.removeAttribute("href");
    verify.hidden = !c.url;
    issuer.textContent = c.issuer;
    issuer.hidden = !!c.url;
    count.textContent = `${current + 1} / ${certs.length}`;
  };

  const move = (d: number) => {
    if (closing) return;
    show(current + d);
    figure.animate?.(
      [
        { opacity: 0, transform: `translateX(${d * 28}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280, easing: EASE },
    );
  };

  const open = (i: number) => {
    show(i);
    const thumb = thumbs[current];
    const card = thumb?.getBoundingClientRect();
    const grow = onScreen(card) && thumb.complete && !!img.animate;
    dialog.classList.toggle("is-growing", grow);
    dialog.showModal();
    if (!grow) return;
    img.style.opacity = "0";
    fly(card!, picture(), thumb.currentSrc, false).then(() => {
      img.style.opacity = "";
    });
  };

  const close = () => {
    if (closing || !dialog.open) return;
    const thumb = thumbs[current];
    const card = thumb?.getBoundingClientRect();
    if (!onScreen(card) || !img.animate) {
      dialog.close();
      return;
    }
    closing = true;
    const big = picture();
    img.style.opacity = "0";
    dialog.classList.add("is-closing");
    fly(card!, big, img.currentSrc || img.src, true).then(() => {
      closing = false;
      dialog.close();
    });
  };

  document.querySelectorAll<HTMLButtonElement>(".cert-zoom").forEach((b) =>
    b.addEventListener("click", () => {
      opener = b;
      open(Number(b.dataset.index));
    }),
  );

  // Cards without an external link open the viewer instead.
  document
    .querySelectorAll<HTMLElement>("div.cert-link")
    .forEach((card) =>
      card.addEventListener("click", () =>
        card.parentElement!.querySelector<HTMLElement>(".cert-zoom")!.click(),
      ),
    );

  dialog.addEventListener("click", (ev) => {
    const t = ev.target as HTMLElement;
    const stepper = t.closest<HTMLElement>("[data-step]");
    if (stepper) move(Number(stepper.dataset.step));
    else if (t.closest("[data-close]") || t === dialog) close();
  });

  dialog.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowRight") move(1);
    else if (ev.key === "ArrowLeft") move(-1);
  });

  dialog.addEventListener("cancel", (ev) => {
    ev.preventDefault();
    close();
  });

  dialog.addEventListener("close", () => {
    img.style.opacity = "";
    dialog.classList.remove("is-growing", "is-closing");
    opener?.focus();
  });
} else {
  document
    .querySelectorAll<HTMLElement>(".cert-zoom")
    .forEach((b) => (b.hidden = true));
}
