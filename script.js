const body = document.body;
const scroller = document.getElementById("snapContainer");
const sections = Array.from(document.querySelectorAll(".snap-section"));
const themeToggle = document.getElementById("themeToggle");
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");
const navLinks = Array.from(document.querySelectorAll('a[href^="#"]')).filter((link) => {
    const href = link.getAttribute("href");
    if (!href) {
        return false;
    }
    return document.querySelector(href) !== null;
});

const themeStorageKey = "portfolio-theme";
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const sectionEnterDuration = 2100;

let themeApplyTimer = 0;
let themeCleanupTimer = 0;
let themeInProgress = false;
let smoothScrollRaf = 0;
let scrollTicking = false;
let activeSectionId = "";

function getInitialTheme() {
    const savedTheme = localStorage.getItem(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") {
        return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
    body.setAttribute("data-theme", theme);
    localStorage.setItem(themeStorageKey, theme);
}

function triggerSectionBounce(section) {
    if (!section) {
        return;
    }

    if (prefersReducedMotion.matches) {
        section.classList.remove("entering");
        return;
    }

    section.classList.remove("entering");
    void section.offsetWidth;
    section.classList.add("entering");

    const previousTimer = Number(section.dataset.enterTimer || 0);
    if (previousTimer) {
        window.clearTimeout(previousTimer);
    }

    const timerId = window.setTimeout(() => {
        section.classList.remove("entering");
        delete section.dataset.enterTimer;
    }, sectionEnterDuration);

    section.dataset.enterTimer = String(timerId);
}

function smoothScrollToTarget(target) {
    if (!scroller || !target) {
        return;
    }

    const scrollerRect = scroller.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const destination = scroller.scrollTop + (targetRect.top - scrollerRect.top);
    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    const end = Math.max(0, Math.min(destination, maxScroll));

    if (prefersReducedMotion.matches) {
        scroller.scrollTop = end;
        return;
    }

    cancelAnimationFrame(smoothScrollRaf);
    const start = scroller.scrollTop;
    const distance = end - start;
    const duration = 560;
    let startTime = 0;

    const easeInOutCubic = (time) => {
        return time < 0.5 ? 4 * time * time * time : 1 - Math.pow(-2 * time + 2, 3) / 2;
    };

    const step = (timestamp) => {
        if (!startTime) {
            startTime = timestamp;
        }
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);
        scroller.scrollTop = start + distance * eased;

        if (progress < 1) {
            smoothScrollRaf = requestAnimationFrame(step);
        }
    };

    smoothScrollRaf = requestAnimationFrame(step);
}

function setActiveSection(nextId, force = false) {
    if (!nextId || (activeSectionId === nextId && !force)) {
        return;
    }

    activeSectionId = nextId;

    sections.forEach((section) => {
        const isActive = section.id === nextId;
        section.classList.toggle("active", isActive);
        if (isActive) {
            triggerSectionBounce(section);
        }
    });

    const allNavTargets = document.querySelectorAll(".desktop-nav a, .mobile-nav a, .section-dots .dot");
    allNavTargets.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${nextId}`;
        link.classList.toggle("active-link", isActive);
        link.classList.toggle("active", isActive);
    });
}

function detectClosestSection() {
    if (!scroller || sections.length === 0) {
        return "home";
    }

    const focusLine = scroller.scrollTop + scroller.clientHeight * 0.42;
    let closestId = sections[0].id;
    let closestDistance = Infinity;

    sections.forEach((section) => {
        const center = section.offsetTop + section.offsetHeight / 2;
        const distance = Math.abs(center - focusLine);
        if (distance < closestDistance) {
            closestDistance = distance;
            closestId = section.id;
        }
    });

    return closestId;
}

function syncActiveSectionFromScroll() {
    if (!scroller) {
        return;
    }

    if (scrollTicking) {
        return;
    }

    scrollTicking = true;
    requestAnimationFrame(() => {
        scrollTicking = false;
        const nextId = detectClosestSection();
        setActiveSection(nextId);
    });
}

applyTheme(getInitialTheme());
setActiveSection("home", true);

themeToggle.addEventListener("click", () => {
    if (themeInProgress) {
        return;
    }

    themeInProgress = true;
    themeToggle.classList.add("is-switching");
    body.classList.add("theme-switching");

    const delay = prefersReducedMotion.matches ? 0 : 18;
    const settleTime = prefersReducedMotion.matches ? 0 : 420;
    const nextTheme = body.getAttribute("data-theme") === "dark" ? "light" : "dark";

    clearTimeout(themeApplyTimer);
    clearTimeout(themeCleanupTimer);

    themeApplyTimer = window.setTimeout(() => {
        applyTheme(nextTheme);
    }, delay);

    themeCleanupTimer = window.setTimeout(() => {
        body.classList.remove("theme-switching");
        themeToggle.classList.remove("is-switching");
        themeInProgress = false;
    }, delay + settleTime);
});

function openMenu() {
    mobileNav.classList.add("open");
    menuToggle.setAttribute("aria-expanded", "true");
}

function closeMenu() {
    mobileNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
    const isOpen = mobileNav.classList.contains("open");
    if (isOpen) {
        closeMenu();
        return;
    }

    openMenu();
});

document.addEventListener("click", (event) => {
    if (!mobileNav.classList.contains("open")) {
        return;
    }

    const clickedInsideMenu = mobileNav.contains(event.target);
    const clickedToggle = menuToggle.contains(event.target);
    if (!clickedInsideMenu && !clickedToggle) {
        closeMenu();
    }
});

navLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
        const href = link.getAttribute("href");
        if (!href || !href.startsWith("#")) {
            return;
        }

        const target = document.querySelector(href);
        if (!target) {
            return;
        }

        event.preventDefault();
        smoothScrollToTarget(target);

        if (target.id === activeSectionId) {
            triggerSectionBounce(target);
        }

        closeMenu();
    });
});

window.addEventListener("resize", () => {
    if (window.innerWidth > 920) {
        closeMenu();
    }
    syncActiveSectionFromScroll();
});

if (scroller) {
    scroller.addEventListener("scroll", syncActiveSectionFromScroll, { passive: true });
    syncActiveSectionFromScroll();
}

const interactiveGlowItems = document.querySelectorAll(".glow-card, .section-shell");
interactiveGlowItems.forEach((element) => {
    element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        element.style.setProperty("--mx", `${x}%`);
        element.style.setProperty("--my", `${y}%`);
    });
});

document.getElementById("year").textContent = new Date().getFullYear();
