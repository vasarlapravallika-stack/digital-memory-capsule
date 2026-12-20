const STORAGE_KEY = "digitalMemoryCapsules";

const form = document.getElementById("capsuleForm");
const titleInput = document.getElementById("capsuleTitle");
const messageInput = document.getElementById("capsuleMessage");
const dateInput = document.getElementById("unlockDate");
const charCount = document.getElementById("charCount");
const grid = document.getElementById("capsuleGrid");
const emptyState = document.getElementById("emptyState");
const capsuleCount = document.getElementById("capsuleCount");
const composer = document.getElementById("composer");
const modal = document.getElementById("messageModal");
const toast = document.getElementById("toast");

let capsules = loadCapsules();

function loadCapsules() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCapsules() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(capsules));
}

function setMinimumDate() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  dateInput.min = now.toISOString().slice(0, 16);
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(timestamp));
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function getCountdown(timestamp) {
  const difference = timestamp - Date.now();
  if (difference <= 0) return null;

  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);
  const minutes = Math.floor((difference % 3600000) / 60000);
  const seconds = Math.floor((difference % 60000) / 1000);
  return { days, hours, minutes, seconds };
}

function renderCapsules() {
  capsuleCount.textContent = `${capsules.length} ${capsules.length === 1 ? "capsule" : "capsules"}`;
  emptyState.classList.toggle("hidden", capsules.length > 0);

  grid.innerHTML = capsules.map((capsule, index) => {
    const unlocked = Date.now() >= capsule.unlockDate;
    const countdown = getCountdown(capsule.unlockDate);

    const countdownHtml = unlocked
      ? '<button class="open-btn" type="button" data-open="' + capsule.id + '">Open your message</button>'
      : `<div class="countdown">
          <div class="time-unit"><strong data-unit="days" data-id="${capsule.id}">${countdown.days}</strong><span>Days</span></div>
          <div class="time-unit"><strong data-unit="hours" data-id="${capsule.id}">${String(countdown.hours).padStart(2, "0")}</strong><span>Hrs</span></div>
          <div class="time-unit"><strong data-unit="minutes" data-id="${capsule.id}">${String(countdown.minutes).padStart(2, "0")}</strong><span>Min</span></div>
          <div class="time-unit"><strong data-unit="seconds" data-id="${capsule.id}">${String(countdown.seconds).padStart(2, "0")}</strong><span>Sec</span></div>
        </div>`;

    return `<article class="capsule-card ${unlocked ? "unlocked" : ""}" style="animation-delay:${index * 60}ms">
      <div class="card-status"><span class="status-dot"></span>${unlocked ? "Unlocked" : "Sealed"}</div>
      <div class="card-actions">
        <button class="delete-btn" type="button" data-delete="${capsule.id}" aria-label="Delete ${escapeHtml(capsule.title)}">×</button>
      </div>
      <h3>${escapeHtml(capsule.title)}</h3>
      <div class="unlock-label">${unlocked ? "Unlocked" : "Unlocks"} · ${formatDate(capsule.unlockDate)}</div>
      ${countdownHtml}
    </article>`;
  }).join("");
}

function updateCountdowns() {
  let changedToUnlocked = false;

  capsules.forEach(capsule => {
    const unlocked = Date.now() >= capsule.unlockDate;
    if (unlocked) {
      const card = grid.querySelector(`[data-open="${capsule.id}"]`)?.closest(".capsule-card");
      if (!card) changedToUnlocked = true;
      return;
    }

    const countdown = getCountdown(capsule.unlockDate);
    if (!countdown) {
      changedToUnlocked = true;
      return;
    }

    Object.entries(countdown).forEach(([unit, value]) => {
      const element = grid.querySelector(`[data-unit="${unit}"][data-id="${capsule.id}"]`);
      if (element) element.textContent = unit === "days" ? value : String(value).padStart(2, "0");
    });
  });

  if (changedToUnlocked) renderCapsules();
}

form.addEventListener("submit", event => {
  event.preventEvent?.();
  event.preventDefault();

  const title = titleInput.value.trim();
  const message = messageInput.value.trim();
  const unlockDate = new Date(dateInput.value).getTime();

  if (!title || !message || !unlockDate) {
    showToast("Please fill out every field");
    return;
  }

  if (unlockDate <= Date.now()) {
    showToast("Choose a future unlock date");
    return;
  }

  capsules.unshift({
    id: (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()),
    title,
    message,
    unlockDate,
    createdAt: Date.now()
  });

  saveCapsules();
  renderCapsules();
  form.reset();
  charCount.textContent = "0 / 2000";
  setMinimumDate();
  composer.classList.remove("show");
  showToast("Your memory is safely sealed");
});

messageInput.addEventListener("input", () => {
  charCount.textContent = `${messageInput.value.length} / 2000`;
});

grid.addEventListener("click", event => {
  const deleteButton = event.target.closest("[data-delete]");
  const openButton = event.target.closest("[data-open]");

  if (deleteButton) {
    const capsule = capsules.find(item => item.id === deleteButton.dataset.delete);
    if (capsule && confirm(`Delete “${capsule.title}”?`)) {
      capsules = capsules.filter(item => item.id !== capsule.id);
      saveCapsules();
      renderCapsules();
      showToast("Capsule deleted");
    }
  }

  if (openButton) {
    const capsule = capsules.find(item => item.id === openButton.dataset.open);
    if (!capsule) return;
    if (Date.now() < capsule.unlockDate) {
      showToast("This capsule is still sealed");
      return;
    }
    document.getElementById("modalTitle").textContent = capsule.title;
    document.getElementById("modalDate").textContent = `Unlocked ${formatDate(capsule.unlockDate)}`;
    document.getElementById("modalMessage").textContent = capsule.message;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
  }
});

function openComposer() {
  composer.classList.add("show");
  if (window.innerWidth <= 700) setTimeout(() => titleInput.focus(), 350);
  else titleInput.focus();
}

document.getElementById("openFormBtn").addEventListener("click", openComposer);
document.getElementById("emptyCreateBtn").addEventListener("click", openComposer);
document.getElementById("closeFormBtn").addEventListener("click", () => composer.classList.remove("show"));

function closeModal() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}
document.getElementById("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });

setMinimumDate();
renderCapsules();
setInterval(updateCountdowns, 1000);
