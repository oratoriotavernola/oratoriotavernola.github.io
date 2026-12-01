import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motion = gsap.matchMedia();

const mobileMenu = document.querySelector('#mobile-menu');
const menuToggle = document.querySelector('.site-header__toggle');
const mobileLayout = window.matchMedia('(max-width: 700px)');

if (typeof mobileMenu.showModal === 'function') {
    const wipe = mobileMenu.querySelector('.mobile-menu__wipe');
    const panel = mobileMenu.querySelector('.mobile-menu__panel');
    const menuLinks = mobileMenu.querySelectorAll('.mobile-menu__links a');
    let menuAnimation;

    function closeMenu() {
        menuAnimation?.kill();
        menuAnimation = undefined;
        gsap.set([wipe, panel, ...menuLinks], { clearProps: 'transform,opacity' });
        mobileMenu.close();
        menuToggle.setAttribute('aria-expanded', 'false');
    }

    function dismissMenu() {
        if (reducedMotion.matches || !menuAnimation?.progress()) {
            closeMenu();
            return;
        }
        menuAnimation.timeScale(1.7).reverse();
    }

    menuToggle.closest('.site-header').classList.add('site-header--enhanced');
    menuToggle.addEventListener('click', () => {
        mobileMenu.showModal();
        menuToggle.setAttribute('aria-expanded', 'true');
        if (reducedMotion.matches) return;

        menuAnimation = gsap.timeline({
            defaults: { ease: 'power3.out' },
            onReverseComplete: closeMenu
        });
        menuAnimation
            .from(wipe, { xPercent: 100, duration: 0.38 }, 0)
            .from(panel, { xPercent: 100, duration: 0.48 }, 0.08)
            .from(menuLinks, { y: 18, opacity: 0, duration: 0.3, stagger: 0.055 }, 0.27);
    });
    mobileMenu.querySelector('.mobile-menu__close').addEventListener('click', dismissMenu);
    mobileMenu.addEventListener('cancel', (event) => {
        event.preventDefault();
        dismissMenu();
    });
    mobileMenu.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        closeMenu();
        const destination = document.getElementById(link.hash.slice(1));
        if (destination) {
            destination.tabIndex = -1;
            destination.focus({ preventScroll: true });
        }
    });
    mobileLayout.addEventListener('change', () => {
        if (!mobileLayout.matches && mobileMenu.open) {
            closeMenu();
            document.querySelector('.site-header > .brand').focus();
        }
    });
}

motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.reading-progress', { scaleX: 0 }, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: true }
    });
});

motion.add('(min-width: 701px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero__art', {
        y: -24,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
});

motion.add('(prefers-reduced-motion: no-preference)', (context) => {
    if (window.scrollY === 0 && !window.location.hash) {
        gsap.from('.hero__intro > *', {
            opacity: 0.6,
            y: 16,
            stagger: 0.08,
            duration: 0.65,
            ease: 'power2.out',
            clearProps: 'opacity,transform'
        });
    }

    context.add('reveal', (target) => {
        gsap.from(target, {
            opacity: 0.65,
            y: 14,
            duration: 0.55,
            ease: 'power2.out',
            clearProps: 'opacity,transform'
        });
    });

    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            context.reveal(entry.target);
        }
    }, { threshold: 0.15 });

    document.querySelectorAll('.feature-row__photo, .middle-heading, .project-card, .activity-gallery__dome, .testimonial-card--featured').forEach((target) => {
        if (target.getBoundingClientRect().top >= window.innerHeight) observer.observe(target);
    });

    return () => observer.disconnect();
});

motion.add('(prefers-reduced-motion: no-preference)', () => {
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    document.querySelectorAll('.gallery-photo, .button, .gallery-lightbox button').forEach((control) => {
        const photo = control.querySelector('.gallery-photo > img');
        const lift = gsap.to(photo || control, {
            ...(photo ? { y: -8 } : { '--button-lift': '-3px' }),
            duration: 0.26,
            ease: 'power2.out',
            paused: true
        });
        let hovered = false;
        function updateLift() {
            if (hovered || control.matches(':focus-visible')) lift.play();
            else lift.reverse();
        }

        control.addEventListener('pointerenter', (event) => {
            if (event.pointerType !== 'mouse') return;
            hovered = true;
            updateLift();
        }, options);
        control.addEventListener('pointerleave', (event) => {
            if (event.pointerType !== 'mouse') return;
            hovered = false;
            updateLift();
        }, options);
        control.addEventListener('focus', updateLift, options);
        control.addEventListener('blur', () => {
            if (!hovered) lift.reverse();
        }, options);
    });
    return () => listeners.abort();
});

const heroTicker = document.querySelector('[data-ticker]');
const heroTrack = heroTicker.querySelector('.ticker__track');
const heroImages = heroTrack.querySelector('.ticker__group');
const heroCopy = heroImages.cloneNode(true);
heroCopy.inert = true;
heroTrack.append(heroCopy);

let heroAnimation;
let heroDistance = 0;
let heroVisible = false;

function updateHeroPlayback() {
    heroAnimation?.paused(!heroVisible || document.hidden);
}

function measureHeroTicker() {
    const distance = heroImages.getBoundingClientRect().width;
    heroCopy.hidden = reducedMotion.matches;
    if (reducedMotion.matches) {
        heroAnimation?.kill();
        heroAnimation = undefined;
        gsap.set(heroTrack, { clearProps: 'transform' });
        return;
    }
    if (!distance || (heroAnimation && distance === heroDistance)) return;

    const offset = heroAnimation ? heroAnimation.progress() * heroDistance : 0;
    heroAnimation?.kill();
    gsap.set(heroTrack, { clearProps: 'transform' });
    heroDistance = distance;
    heroAnimation = gsap.to(heroTrack, {
        x: -distance,
        duration: distance / 50,
        ease: 'none',
        repeat: -1,
        paused: true
    });
    heroAnimation.progress((offset % distance) / distance);
    updateHeroPlayback();
}

new ResizeObserver(measureHeroTicker).observe(heroImages);
new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    updateHeroPlayback();
}).observe(heroTicker);
document.addEventListener('visibilitychange', updateHeroPlayback);
reducedMotion.addEventListener('change', measureHeroTicker);
measureHeroTicker();

const galleryDome = document.querySelector('[data-gallery-dome]');
const gallerySphere = galleryDome.querySelector('.activity-gallery__sphere');
const domeRotation = { turn: 0, tilt: 0 };
let domePointer;
let draggedDome = false;

function renderDome() {
    gallerySphere.style.setProperty('--dome-turn', `${domeRotation.turn}deg`);
    gallerySphere.style.setProperty('--dome-tilt', `${domeRotation.tilt}deg`);
}

galleryDome.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    gsap.killTweensOf(domeRotation);
    draggedDome = false;
    domePointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        ...domeRotation
    };
});

galleryDome.addEventListener('dragstart', (event) => event.preventDefault());
galleryDome.addEventListener('pointermove', (event) => {
    if (event.pointerId !== domePointer?.id) return;
    const dx = event.clientX - domePointer.x;
    const dy = event.clientY - domePointer.y;
    if (!draggedDome) {
        if (Math.hypot(dx, dy) < 6) return;
        if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return;
        draggedDome = true;
        galleryDome.setPointerCapture(event.pointerId);
        galleryDome.dataset.dragging = '';
    }

    const degreesPerPixel = 170 / galleryDome.clientWidth;
    domeRotation.turn = domePointer.turn + dx * degreesPerPixel;
    domeRotation.tilt = gsap.utils.clamp(-48, 48, domePointer.tilt - dy * degreesPerPixel);
    renderDome();
});

for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(event, (pointerEvent) => {
        if (pointerEvent.pointerId !== domePointer?.id) return;
        domePointer = undefined;
        delete galleryDome.dataset.dragging;
    });
}

galleryDome.addEventListener('click', (event) => {
    if (!draggedDome || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
}, { capture: true });

function rotateDome(turn, tilt) {
    gsap.to(domeRotation, {
        turn,
        tilt: gsap.utils.clamp(-48, 48, tilt),
        duration: reducedMotion.matches ? 0 : 0.3,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: renderDome
    });
}

galleryDome.addEventListener('keydown', (event) => {
    const directions = { ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] };
    const direction = directions[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    rotateDome(domeRotation.turn + direction[0], domeRotation.tilt + direction[1]);
});

galleryDome.addEventListener('focusin', (event) => {
    const panel = event.target.closest('.gallery-photo:focus-visible');
    if (!panel) return;

    const yaw = parseFloat(panel.style.getPropertyValue('--dome-yaw'));
    const pitch = parseFloat(panel.style.getPropertyValue('--dome-pitch'));
    const distance = gsap.utils.wrap(-180, 180, -yaw - domeRotation.turn);
    rotateDome(domeRotation.turn + distance, pitch);
});

const galleryDialog = document.querySelector('#gallery-lightbox');
const galleryDialogPhoto = galleryDialog.querySelector('.gallery-lightbox__image');
const galleryStatus = galleryDialog.querySelector('.gallery-lightbox__status');
const galleryLinks = [...document.querySelectorAll('.gallery-photo')];
let galleryEntrance;
let galleryIndex = 0;

function resetGalleryEntrance() {
    galleryEntrance?.revert();
    galleryEntrance = undefined;
}

reducedMotion.addEventListener('change', resetGalleryEntrance);

function showGalleryPhoto(index) {
    galleryIndex = (index + galleryLinks.length) % galleryLinks.length;
    const link = galleryLinks[galleryIndex];
    galleryDialogPhoto.src = link.href;
    galleryDialogPhoto.alt = link.querySelector('img').alt;
    galleryStatus.textContent = `${galleryIndex + 1} di ${galleryLinks.length}`;
}

function animateGalleryPhoto(direction = 0) {
    resetGalleryEntrance();
    if (reducedMotion.matches) return;

    galleryEntrance = gsap.from(galleryDialogPhoto, {
        opacity: 0,
        x: direction * 24,
        scale: direction ? 1 : 0.96,
        duration: 0.3,
        ease: 'power2.out',
        clearProps: 'opacity,transform'
    });
}

function stepGallery(direction) {
    showGalleryPhoto(galleryIndex + direction);
    animateGalleryPhoto(direction);
}

galleryLinks.forEach((link, index) => {
    link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof galleryDialog.showModal !== 'function') return;

        event.preventDefault();
        showGalleryPhoto(index);
        galleryDialog.showModal();
        animateGalleryPhoto();
    });
});

galleryDialog.querySelector('.gallery-lightbox__previous').addEventListener('click', () => stepGallery(-1));
galleryDialog.querySelector('.gallery-lightbox__next').addEventListener('click', () => stepGallery(1));
galleryDialog.querySelector('.gallery-lightbox__close').addEventListener('click', () => galleryDialog.close());
galleryDialog.addEventListener('click', (event) => {
    if (event.target === galleryDialog || event.target === galleryDialogPhoto) galleryDialog.close();
});
galleryDialog.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    stepGallery(event.key === 'ArrowLeft' ? -1 : 1);
});
galleryDialog.addEventListener('close', () => {
    if (!galleryDialog.open) resetGalleryEntrance();
});

const testimonialViewport = document.querySelector('.community__scroll');
const testimonialList = testimonialViewport.querySelector('.testimonial-list');
const marqueePreference = window.matchMedia('(min-width: 701px) and (prefers-reduced-motion: no-preference)');
let testimonialClone;
let isVisible = false;
let carriedDistance = 0;

function advanceTestimonials(_time, elapsed) {
    carriedDistance += Math.min(elapsed, 100) * 0.05;
    const pixels = Math.floor(carriedDistance);
    if (!pixels) return;

    testimonialViewport.scrollLeft = (testimonialViewport.scrollLeft + pixels) % testimonialList.offsetWidth;
    carriedDistance -= pixels;
}

function updateTestimonialPlayback() {
    gsap.ticker.remove(advanceTestimonials);
    const paused = testimonialViewport.matches(':focus-visible');
    if (testimonialClone && isVisible && !document.hidden && !paused) {
        gsap.ticker.add(advanceTestimonials);
    }
}

function configureTestimonials() {
    testimonialClone?.remove();
    testimonialClone = null;
    if (marqueePreference.matches) {
        testimonialClone = testimonialList.cloneNode(true);
        testimonialClone.setAttribute('aria-hidden', 'true');
        testimonialClone.inert = true;
        testimonialViewport.append(testimonialClone);
        testimonialViewport.scrollLeft = Math.max(0, (testimonialList.offsetWidth - testimonialViewport.clientWidth) / 2);
    } else {
        testimonialViewport.scrollLeft = 0;
    }

    updateTestimonialPlayback();
}

new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    updateTestimonialPlayback();
}).observe(testimonialViewport);

marqueePreference.addEventListener('change', configureTestimonials);
document.addEventListener('visibilitychange', updateTestimonialPlayback);
for (const event of ['focusin', 'focusout', 'pointerdown', 'keydown']) {
    testimonialViewport.addEventListener(event, () => requestAnimationFrame(updateTestimonialPlayback));
}
configureTestimonials();
