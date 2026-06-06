/* ============================================================
   TASKFLOW — LANDING PAGE LOGIC
   Kinetic interactions & scroll-driven animations
   ============================================================ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  // Check auth and redirect if logged in
  AUTH.requireGuest();

  /* ── Theme Toggle ─────────────────────────────────────────── */
  const themeToggle = document.getElementById('themeToggle');
  
  function applyTheme(theme) {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  const savedTheme = localStorage.getItem('taskflow_theme') || 'dark';
  applyTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'light' ? 'dark' : 'light';
      applyTheme(next);
      localStorage.setItem('taskflow_theme', next);
    });
  }

  /* ── Scroll Reveal (Intersection Observer) ────────────────── */
  const revealElements = document.querySelectorAll('.reveal');
  if (revealElements.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    revealElements.forEach(el => observer.observe(el));
  }

  /* ── Scroll-Aware Landing Header ──────────────────────────── */
  const header = document.getElementById('header');
  if (header && header.classList.contains('landing-header')) {
    let lastScroll = 0;
    const scrollThreshold = 60;

    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      
      if (scrollY > scrollThreshold) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
      
      lastScroll = scrollY;
    }, { passive: true });
  }

  /* ── Smooth Scroll for Anchor Links ───────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ── Animated Counter for Hero Stats ──────────────────────── */
  function animateCounter(element, target, duration = 1200) {
    const start = 0;
    const startTime = performance.now();
    
    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - eased) * eased);
      
      element.textContent = current;
      
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = target;
      }
    }
    
    requestAnimationFrame(update);
  }

  /* ── Stagger Feature Cards on Reveal ──────────────────────── */
  const featureCards = document.querySelectorAll('.feature-card');
  if (featureCards.length) {
    const featureObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const cards = entry.target.querySelectorAll('.feature-card');
          cards.forEach((card, i) => {
            card.style.transitionDelay = `${i * 80}ms`;
            card.classList.add('revealed');
          });
          featureObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    const featuresGrid = document.querySelector('.features-grid');
    if (featuresGrid) {
      featureObserver.observe(featuresGrid);
    }
  }

  /* ── Step Rows Stagger ────────────────────────────────────── */
  const stepRows = document.querySelectorAll('.step-row');
  if (stepRows.length) {
    const stepObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          stepObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -20px 0px' });

    stepRows.forEach((row, i) => {
      row.style.transitionDelay = `${i * 100}ms`;
      stepObserver.observe(row);
    });
  }

  /* ── Parallax-lite on Hero Title ───────────────────────────── */
  const heroTitle = document.querySelector('.hero-title');
  if (heroTitle) {
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const opacity = Math.max(0, 1 - scrollY / 600);
      const translate = scrollY * 0.15;
      heroTitle.style.transform = `translateY(${translate}px)`;
      heroTitle.style.opacity = opacity;
    }, { passive: true });
  }
});
