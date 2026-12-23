'use strict';

(() => {
  document.documentElement.classList.add('js-ready');

  /* ========================================================================
     1. Scroll Reveal via IntersectionObserver (butter-smooth, zero jank)
     ======================================================================== */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px 80px 0px', threshold: 0.02 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ========================================================================
     2. Sticky Bottom CTA Bar Smart Visibility
        Shows after scrolling past hero, hides gracefully over #enroll & footer
     ======================================================================== */
  const stickyBar = document.getElementById('stickyCtaBar');
  const enrollSection = document.getElementById('enroll');
  const siteFooter = document.querySelector('.site-footer');
  let enrollVisible = false;
  let footerVisible = false;

  if (stickyBar && 'IntersectionObserver' in window) {
    if (enrollSection) {
      new IntersectionObserver(
        (entries) => {
          enrollVisible = entries[0]?.isIntersecting ?? false;
          updateStickyBar();
        },
        { threshold: 0.01 }
      ).observe(enrollSection);
    }
    if (siteFooter) {
      new IntersectionObserver(
        (entries) => {
          footerVisible = entries[0]?.isIntersecting ?? false;
          updateStickyBar();
        },
        { threshold: 0.01 }
      ).observe(siteFooter);
    }
  }

  function updateStickyBar() {
    if (!stickyBar) return;
    const pastHero = window.scrollY > 460;
    stickyBar.classList.toggle('visible', pastHero && !enrollVisible && !footerVisible);
  }

  window.addEventListener('scroll', updateStickyBar, { passive: true });
  updateStickyBar();

  /* ========================================================================
     2B. Auto-Pause Off-Screen Marquees (Saves mobile GPU & smooths scroll)
     ======================================================================== */
  if ('IntersectionObserver' in window) {
    const mqIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const track = entry.target.querySelector('.marquee-track');
          if (track) track.classList.toggle('is-paused', !entry.isIntersecting);
        }
      },
      { rootMargin: '120px 0px 120px 0px' }
    );
    document.querySelectorAll('.marquee-wrap').forEach((wrap) => mqIo.observe(wrap));
  }

  /* ========================================================================
     3. Instant 1-Tap Video Player + Seamless Tab Switching
        Pre-mounts the real Facebook player as you scroll near #video so
        there is NO double play button (1 tap plays immediately!).
     ======================================================================== */
  const mainVideoStage = document.getElementById('mainVideoStage');
  const mainVideoQuote = document.getElementById('mainVideoQuote');
  const mainVideoFbLink = document.getElementById('mainVideoFbLink');
  const videoTabs = document.querySelectorAll('.video-tab-btn');

  let activeVideo = {
    embed: videoTabs[0]?.dataset.videoEmbed || '',
    poster: videoTabs[0]?.dataset.videoPoster || '/assets/fb/reel_main.webp',
    url: videoTabs[0]?.dataset.videoUrl || 'https://www.facebook.com/share/v/1F3Tr95J1q/',
    quote: videoTabs[0]?.dataset.videoQuote || '',
    ratio: videoTabs[0]?.dataset.videoRatio || '16/9',
  };
  let videoMounted = false;

  function buildEmbedUrl(baseEmbed, autoplay, width, height) {
    if (!baseEmbed) return '';
    let cleaned = baseEmbed
      .replace(/&autoplay=(true|false|1|0)/gi, '')
      .replace(/&width=\d+/gi, '')
      .replace(/&height=\d+/gi, '');
    if (width && height) {
      cleaned += `&width=${width}&height=${height}`;
    }
    return autoplay ? `${cleaned}&autoplay=true` : cleaned;
  }

  function mountMainVideoIframe(autoplay = false) {
    if (!mainVideoStage || !activeVideo.embed) return;
    videoMounted = true;
    const isPortrait = activeVideo.ratio === '9/16';
    mainVideoStage.classList.toggle('is-portrait', isPortrait);
    mainVideoStage.innerHTML = '';

    // Measure final stage box AFTER aspect-ratio class update so Facebook receives exact W x H
    const rect = mainVideoStage.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width || (isPortrait ? 340 : 784)));
    const h = Math.max(124, Math.round(rect.height || (isPortrait ? Math.round((w * 16) / 9) : Math.round((w * 9) / 16))));

    const loader = document.createElement('div');
    loader.className = 'video-loading-shimmer';
    loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML = '<span class="video-spinner"></span><span>ভিডিও প্লেয়ার তৈরি হচ্ছে...</span>';
    mainVideoStage.appendChild(loader);

    const iframe = document.createElement('iframe');
    iframe.className = 'video-iframe is-loading';
    iframe.src = buildEmbedUrl(activeVideo.embed, autoplay, w, h);
    iframe.width = String(w);
    iframe.height = String(h);
    iframe.setAttribute('scrolling', 'no');
    iframe.title = 'আল মদিনা একাডেমি ভিডিও';
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen; web-share';
    iframe.allowFullscreen = true;
    iframe.addEventListener('load', () => {
      iframe.classList.remove('is-loading');
      loader.remove();
    });
    mainVideoStage.appendChild(iframe);
  }

  const initialPlayBtn = document.getElementById('mainVideoPlayBtn');
  if (initialPlayBtn) {
    initialPlayBtn.addEventListener('click', () => mountMainVideoIframe(true));
  }

  // Pre-mount the real Facebook player just before the user scrolls to #video
  // so they only ever tap ONCE on the real player (never double-clicking!)
  if (mainVideoStage && 'IntersectionObserver' in window) {
    const vidIo = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !videoMounted) {
          vidIo.disconnect();
          mountMainVideoIframe(false);
        }
      },
      { rootMargin: '420px 0px 420px 0px', threshold: 0.01 }
    );
    vidIo.observe(mainVideoStage);
  } else if (mainVideoStage) {
    mountMainVideoIframe(false);
  }

  videoTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      videoTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      activeVideo = {
        embed: tab.dataset.videoEmbed || '',
        poster: tab.dataset.videoPoster || '/assets/fb/reel_main.webp',
        url: tab.dataset.videoUrl || 'https://www.facebook.com/share/v/1F3Tr95J1q/',
        quote: tab.dataset.videoQuote || '',
        ratio: tab.dataset.videoRatio || '16/9',
      };
      if (mainVideoQuote) mainVideoQuote.textContent = activeVideo.quote;
      if (mainVideoFbLink) mainVideoFbLink.href = activeVideo.url;
      mountMainVideoIframe(true);
    });
  });

  /* ========================================================================
     4. Benefits Fanned 5-Card Deck (Click, Arrow, Keyboard, Touch Swipe)
     ======================================================================== */
  const deckStage = document.getElementById('benefitsDeck');
  const deckCards = deckStage ? Array.from(deckStage.querySelectorAll('.deck-card')) : [];
  const deckDotsHost = document.getElementById('deckDots');
  const deckPrev = document.getElementById('deckPrev');
  const deckNext = document.getElementById('deckNext');
  let deckIdx = 0;

  function renderDeck() {
    const n = deckCards.length;
    if (!n) return;
    deckCards.forEach((card, i) => {
      let diff = (i - deckIdx + n) % n;
      if (diff > Math.floor(n / 2)) diff -= n;
      card.setAttribute('data-pos', String(diff));
      card.setAttribute('aria-hidden', diff === 0 ? 'false' : 'true');
    });
    if (deckDotsHost) {
      deckDotsHost.querySelectorAll('.deck-dot').forEach((d, i) => {
        d.classList.toggle('active', i === deckIdx);
        d.setAttribute('aria-selected', i === deckIdx ? 'true' : 'false');
      });
    }
  }

  if (deckCards.length && deckDotsHost) {
    deckCards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'deck-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `সুবিধা ${i + 1}`);
      dot.addEventListener('click', () => {
        deckIdx = i;
        renderDeck();
      });
      deckDotsHost.appendChild(dot);
    });

    deckCards.forEach((card, i) => {
      card.addEventListener('click', () => {
        if (i === deckIdx) {
          deckIdx = (deckIdx + 1) % deckCards.length;
        } else {
          deckIdx = i;
        }
        renderDeck();
      });
    });

    deckPrev?.addEventListener('click', () => {
      deckIdx = (deckIdx - 1 + deckCards.length) % deckCards.length;
      renderDeck();
    });
    deckNext?.addEventListener('click', () => {
      deckIdx = (deckIdx + 1) % deckCards.length;
      renderDeck();
    });

    // Touch swipe support
    let startX = 0;
    deckStage.addEventListener(
      'touchstart',
      (e) => {
        startX = e.touches[0].clientX;
      },
      { passive: true }
    );
    deckStage.addEventListener(
      'touchend',
      (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 42) {
          deckIdx = dx < 0 ? (deckIdx + 1) % deckCards.length : (deckIdx - 1 + deckCards.length) % deckCards.length;
          renderDeck();
        }
      },
      { passive: true }
    );

    renderDeck();
  }

  /* ========================================================================
     5. 3-Slide Proof Viewer (Curriculum Section)
     ======================================================================== */
  const proofSlides = [
    {
      img: '/assets/fb/reel_before_after.webp',
      caption: '১/৩ — আল মদিনা একাডেমির অনুশীলনে শিক্ষার্থীর পরিচ্ছন্ন বাংলা হাতের লেখা',
      counter: '১ / ৩',
    },
    {
      img: '/assets/fb/hw_bangla_real.webp',
      caption: '২/৩ — নিয়মিত অনুশীলন ও দিকনির্দেশনায় বাংলা হাতের লেখার উন্নতি',
      counter: '২ / ৩',
    },
    {
      img: '/assets/fb/hw_arabic_real.webp',
      caption: '৩/৩ — বাংলা ও ইংরেজির পাশাপাশি আরবি হাতের লেখার নমুনা',
      counter: '৩ / ৩',
    },
  ];
  let proofIdx = 0;
  const proofImg = document.getElementById('proofImg');
  const proofCaption = document.getElementById('proofCaption');
  const proofCounter = document.getElementById('proofCounter');

  function renderProof() {
    const s = proofSlides[proofIdx];
    if (!s || !proofImg) return;
    proofImg.src = s.img;
    if (proofCaption) proofCaption.textContent = s.caption;
    if (proofCounter) proofCounter.textContent = s.counter;
  }

  document.getElementById('proofPrev')?.addEventListener('click', () => {
    proofIdx = (proofIdx - 1 + proofSlides.length) % proofSlides.length;
    renderProof();
  });
  document.getElementById('proofNext')?.addEventListener('click', () => {
    proofIdx = (proofIdx + 1) % proofSlides.length;
    renderProof();
  });

  /* ========================================================================
     6. Workbooks Expandable Details Toggle
     ======================================================================== */
  document.querySelectorAll('.wb-open-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
    });
  });

  /* ========================================================================
     7. Instant Form Modal Controller (#enrollModalShell & #bookOrderModalShell)
        + Batch Selector Sync + Zero-Scroll Enrollment CTA Interception
     ======================================================================== */
  const enrollModalShell = document.getElementById('enrollModalShell');
  const bookOrderModalShell = document.getElementById('bookOrderModalShell');
  const formModalShells = [enrollModalShell, bookOrderModalShell].filter(Boolean);

  function syncBodyScrollLock() {
    const anyFormOpen = formModalShells.some((el) => el.classList.contains('is-modal-open'));
    const anyOtherModalOpen = [reelModal, zoomModal, privacyModal].some((m) => m && !m.hidden);
    document.body.style.overflow = anyFormOpen || anyOtherModalOpen ? 'hidden' : '';
  }

  function closeFormModal(shell) {
    if (!shell) return;
    shell.classList.remove('is-modal-open');
    shell.removeAttribute('role');
    shell.removeAttribute('aria-modal');
    syncBodyScrollLock();
    if (typeof window.__syncBookCartFloat === 'function') window.__syncBookCartFloat();
  }

  function closeAllFormModals() {
    formModalShells.forEach((s) => {
      s.classList.remove('is-modal-open');
      s.removeAttribute('role');
      s.removeAttribute('aria-modal');
    });
    syncBodyScrollLock();
    if (typeof window.__syncBookCartFloat === 'function') window.__syncBookCartFloat();
  }

  function openFormModal(shell) {
    if (!shell) return;
    closeAllFormModals();
    shell.classList.add('is-modal-open');
    shell.setAttribute('role', 'dialog');
    shell.setAttribute('aria-modal', 'true');
    const innerCard = shell.firstElementChild;
    if (innerCard) innerCard.scrollTop = 0;
    shell.scrollTop = 0;
    syncBodyScrollLock();
    if (typeof window.__syncBookCartFloat === 'function') window.__syncBookCartFloat();
  }

  document.querySelectorAll('[data-close-form-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-close-form-modal');
      closeFormModal(targetId ? document.getElementById(targetId) : null);
    });
  });

  formModalShells.forEach((shell) => {
    shell.addEventListener('click', (e) => {
      if (e.target === shell && shell.classList.contains('is-modal-open')) {
        closeFormModal(shell);
      }
    });
  });

  // Clicking ANY "ভর্তি হোন" / "#enroll" CTA opens the enrollment form IMMEDIATELY (zero scrolling!)
  document.querySelectorAll('a[href="#enroll"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (!enrollModalShell) return;
      e.preventDefault();
      if (enrollForm && successBox && !successBox.hidden) {
        enrollForm.hidden = false;
        successBox.hidden = true;
      }
      openFormModal(enrollModalShell);
    });
  });

  const batchCards = document.querySelectorAll('.batch-card');
  const batchSelect = document.getElementById('batch');
  batchCards.forEach((card) => {
    const selectBatch = () => {
      const val = card.dataset.batchValue;
      batchCards.forEach((c) => {
        c.classList.remove('selected');
        const b = c.querySelector('.batch-choose-btn');
        if (b) b.textContent = 'এই ব্যাচ বেছে নিন';
      });
      card.classList.add('selected');
      const btn = card.querySelector('.batch-choose-btn');
      if (btn) btn.textContent = 'নির্বাচিত — ফরম খুলুন';
      if (batchSelect && val) batchSelect.value = val;
    };

    card.addEventListener('click', (e) => {
      selectBatch();
      if (e.target.closest('.batch-choose-btn') && enrollModalShell) {
        openFormModal(enrollModalShell);
      }
    });
  });

  /* ========================================================================
     8. Modals: Video Reel Lightbox, Image Zoom Lightbox, Privacy Policy
     ======================================================================== */
  const reelModal = document.getElementById('reelModal');
  const reelModalTitle = document.getElementById('reelModalTitle');
  const reelFrameHost = document.getElementById('reelFrameHost');
  const reelDirectFb = document.getElementById('reelDirectFb');

  const zoomModal = document.getElementById('zoomModal');
  const zoomModalImg = document.getElementById('zoomModalImg');
  const zoomModalCaption = document.getElementById('zoomModalCaption');

  const privacyModal = document.getElementById('privacyModal');

  function closeAllModals() {
    [reelModal, zoomModal, privacyModal].forEach((m) => {
      if (m) m.hidden = true;
    });
    if (reelFrameHost) reelFrameHost.innerHTML = '';
    closeAllFormModals();
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });
  [reelModal, zoomModal, privacyModal].forEach((m) => {
    m?.addEventListener('click', (e) => {
      if (e.target === m) closeAllModals();
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  /* Inline Reel Playback: pauses marquee right in place & plays inside card */
  const reelMarqueeWrap = document.getElementById('reelMarqueeWrap');
  const reelMarqueeTrack = document.getElementById('reelMarqueeTrack');
  let activeReelCard = null;

  function stopInlineReel() {
    if (activeReelCard) {
      activeReelCard.classList.remove('is-inline-playing');
      activeReelCard.querySelector('.reel-inline-player')?.remove();
      activeReelCard = null;
    }
    if (reelMarqueeTrack) {
      reelMarqueeTrack.classList.remove('is-playing');
    }
  }

  function startInlineReel(card) {
    if (!card || card === activeReelCard) return;
    stopInlineReel();

    const mediaBox = card.querySelector('.reel-media-box') || card;
    activeReelCard = card;
    card.classList.add('is-inline-playing');
    if (reelMarqueeTrack) {
      reelMarqueeTrack.classList.add('is-playing');
    }

    // Measure final mediaBox dimensions AFTER .is-inline-playing applies any aspect-ratio rule
    const ratio = card.dataset.reelRatio || '16/9';
    const rect = mediaBox.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width || 320));
    let h = Math.round(rect.height || 0);
    if (!h) {
      if (ratio === '9/16') h = Math.round((w * 16) / 9);
      else if (ratio === '1/1') h = w;
      else h = Math.round((w * 9) / 16);
    }

    const player = document.createElement('div');
    player.className = 'reel-inline-player';
    player.addEventListener('click', (ev) => ev.stopPropagation());

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'reel-inline-close';
    closeBtn.setAttribute('aria-label', 'ভিডিও বন্ধ করুন');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      stopInlineReel();
    });
    player.appendChild(closeBtn);

    const loader = document.createElement('div');
    loader.className = 'video-loading-shimmer';
    loader.innerHTML = '<span class="video-spinner"></span><span style="font-size:0.78rem;">লোড হচ্ছে...</span>';
    player.appendChild(loader);

    const baseEmbed = (card.dataset.reelEmbed || '')
      .replace(/&width=\d+/gi, '')
      .replace(/&height=\d+/gi, '');
    const embedSrc = `${baseEmbed}&width=${w}&height=${h}`;

    const iframe = document.createElement('iframe');
    iframe.className = 'reel-inline-iframe is-loading';
    iframe.src = embedSrc;
    iframe.width = String(w);
    iframe.height = String(h);
    iframe.setAttribute('scrolling', 'no');
    iframe.title = card.dataset.reelTitle || 'ভিডিও';
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen; web-share';
    iframe.allowFullscreen = true;
    iframe.addEventListener('load', () => {
      iframe.classList.remove('is-loading');
      loader.remove();
    });
    player.appendChild(iframe);

    mediaBox.appendChild(player);
  }

  document.querySelectorAll('.reel-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.reel-inline-player') || e.target.closest('a')) return;
      startInlineReel(card);
    });
    card.addEventListener('keydown', (e) => {
      if (e.target.closest('a')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startInlineReel(card);
      }
    });
  });

  // Clicking outside the playing reel card stops video & resumes marquee smoothly
  document.addEventListener('click', (e) => {
    if (activeReelCard && !e.target.closest('.reel-card.is-inline-playing')) {
      stopInlineReel();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeReelCard) stopInlineReel();
  });

  // Stop inline reel automatically if user scrolls far away from the reviews section
  const reviewsObserverTarget = reelMarqueeWrap || document.getElementById('reviewsGrid');
  if (reviewsObserverTarget && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting && activeReelCard) {
          stopInlineReel();
        }
      },
      { threshold: 0 }
    ).observe(reviewsObserverTarget);
  }

  /* Category Filters for Video Reviews (#reviewFilterTabs) & Photo Gallery (#galleryFilterTabs) */
  const reviewFilterBtns = document.querySelectorAll('#reviewFilterTabs [data-review-filter]');
  const reviewCards = document.querySelectorAll('#reviewsGrid .reel-card');
  reviewFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-review-filter') || 'all';
      stopInlineReel();
      reviewFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      reviewCards.forEach((card) => {
        const show = cat === 'all' || card.getAttribute('data-review-cat') === cat;
        card.hidden = !show;
        if (show) card.classList.add('is-visible');
      });
    });
  });

  const galleryFilterBtns = document.querySelectorAll('#galleryFilterTabs [data-gallery-filter]');
  const galleryTiles = document.querySelectorAll('#galleryGrid .gallery-tile');
  galleryFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-gallery-filter') || 'all';
      galleryFilterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      galleryTiles.forEach((tile) => {
        const show = cat === 'all' || tile.getAttribute('data-gallery-cat') === cat;
        tile.hidden = !show;
        if (show) tile.classList.add('is-visible');
      });
    });
  });

  document.querySelectorAll('[data-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!zoomModal || !zoomModalImg) return;
      zoomModalImg.src = btn.dataset.zoom || '';
      zoomModalImg.alt = btn.dataset.caption || 'হাতের লেখার নমুনা';
      if (zoomModalCaption) zoomModalCaption.textContent = btn.dataset.caption || 'হাতের লেখার নমুনা';
      zoomModal.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  });

  document.getElementById('openPrivacyBtn')?.addEventListener('click', () => {
    if (!privacyModal) return;
    privacyModal.hidden = false;
    document.body.style.overflow = 'hidden';
  });

  /* ========================================================================
     9. Exclusive FAQ Accordion
     ======================================================================== */
  const faqItems = document.querySelectorAll('#faqAccordion .faq-item');
  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    trigger?.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      faqItems.forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ========================================================================
     10. 4-Service Adaptive Enrollment Form + Validation + Sheet & Gmail Sync
         Services: online (1,550 BDT), residential / non_residential / home_tutor (আলোচনা সাপেক্ষে)
     ======================================================================== */
  const SERVICE_CONFIGS = {
    online: {
      idPrefix: 'AMH-ONL',
      tag: '[অনলাইন]',
      title: 'অনলাইন প্রশিক্ষণ (মাসে ২৪ দিন)',
      modalTitle: 'অনলাইন প্রশিক্ষণ (মাসে ২৪ দিন) — ১,৫৫০ টাকা',
      fee: '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)',
      feeShort: '১,৫৫০ টাকা',
      negotiable: false,
      priceLabel: 'অনলাইন কোর্স প্যাকেজ মূল্য',
      priceVal: '১,৫৫০ টাকা',
      priceSub: '(মাসে ২৪ দিন Zoom সরাসরি অনলাইন ক্লাস • ক্যাশ অন ডেলিভারি)',
      namePlaceholder: 'শিক্ষার্থী বা অভিভাবকের নাম',
      classPlaceholder: 'শিক্ষার্থীর বয়স / শ্রেণি (সকলের জন্য উন্মুক্ত)',
      addressPlaceholder: 'ঠিকানা (বাসা/রোড, এলাকা, জেলা)',
      submitLabel: 'অনলাইন প্রশিক্ষণে আবেদন কনফার্ম করুন (১,৫৫০৳)',
      note: 'কোনো অগ্রিম পেমেন্টের প্রয়োজন নেই — আবেদন জমা দিলে আমাদের টিম কল করে নিশ্চিত করবে।',
      batches: [
        'অনলাইন নিয়মিত ব্যাচ (মাসে ২৪ দিন — Zoom লাইভ ক্লাস)',
        'আগে ১টি ফ্রি ডেমো ক্লাস করতে চাই',
      ],
    },
    residential: {
      idPrefix: 'AMH-RES',
      tag: '[আবাসিক]',
      title: 'আবাসিক ও প্রতিষ্ঠানভিত্তিক প্রশিক্ষণ',
      modalTitle: 'আবাসিক ও প্রতিষ্ঠানভিত্তিক প্রশিক্ষণ — আলোচনা সাপেক্ষে',
      fee: 'আলোচনা সাপেক্ষে',
      feeShort: 'আলোচনা সাপেক্ষে',
      negotiable: true,
      priceLabel: 'আবাসিক / প্রতিষ্ঠানভিত্তিক ফি',
      priceVal: 'আলোচনা সাপেক্ষে',
      priceSub: '(একাডেমিতে অবস্থান বা স্কুল, মাদরাসা ও শিক্ষাপ্রতিষ্ঠান অনুযায়ী আলোচনা সাপেক্ষে)',
      namePlaceholder: 'অভিভাবক / প্রতিষ্ঠান প্রধানের নাম',
      classPlaceholder: 'শিক্ষার্থীর বয়স/শ্রেণি বা মোট শিক্ষার্থী সংখ্যা',
      addressPlaceholder: 'স্কুল, মাদরাসা বা বাসার পূর্ণ ঠিকানা (এলাকা, থানা, জেলা)',
      submitLabel: 'আবাসিক / প্রতিষ্ঠানভিত্তিক আবেদন জমা দিন',
      note: 'ফি আলোচনা সাপেক্ষে — আবেদন জমা দিলে আমাদের টিম কল করে বিস্তারিত কথা বলবে।',
      batches: [
        'প্রতিষ্ঠানভিত্তিক প্রশিক্ষণ (স্কুল, মাদরাসা ও শিক্ষাপ্রতিষ্ঠান)',
        'আবাসিক প্রশিক্ষণ (একাডেমিতে অবস্থান করে নিবিড় প্রশিক্ষণ)',
        'সময় ও ফি আলোচনা সাপেক্ষে',
      ],
    },
    non_residential: {
      idPrefix: 'AMH-NON',
      tag: '[অনাবাসিক]',
      title: 'অনাবাসিক প্রশিক্ষণ',
      modalTitle: 'অনাবাসিক প্রশিক্ষণ — আলোচনা সাপেক্ষে',
      fee: 'আলোচনা সাপেক্ষে',
      feeShort: 'আলোচনা সাপেক্ষে',
      negotiable: true,
      priceLabel: 'অনাবাসিক প্রশিক্ষণ ফি',
      priceVal: 'আলোচনা সাপেক্ষে',
      priceSub: '(নির্ধারিত ক্লাসের মাধ্যমে একাডেমিতে উপস্থিত হয়ে প্রশিক্ষণ — আলোচনা সাপেক্ষে)',
      namePlaceholder: 'শিক্ষার্থী বা অভিভাবকের নাম',
      classPlaceholder: 'শিক্ষার্থীর বয়স / শ্রেণি (সকলের জন্য উন্মুক্ত)',
      addressPlaceholder: 'বর্তমান ঠিকানা (এলাকা, থানা, জেলা)',
      submitLabel: 'অনাবাসিক প্রশিক্ষণ আবেদন জমা দিন',
      note: 'ফি আলোচনা সাপেক্ষে — আবেদন জমা দিলে আমাদের টিম কল করে সময় ও ফি জানাবে।',
      batches: [
        'অনাবাসিক প্রশিক্ষণ — সকালের ব্যাচ (একাডেমিতে সরাসরি)',
        'অনাবাসিক প্রশিক্ষণ — বিকেলের ব্যাচ (একাডেমিতে সরাসরি)',
        'অনাবাসিক প্রশিক্ষণ — সময় ও ফি আলোচনা সাপেক্ষে',
      ],
    },
    home_tutor: {
      idPrefix: 'AMH-HOM',
      tag: '[হোম টিউটর]',
      title: 'হোম টিউটর',
      modalTitle: 'হোম টিউটর — আলোচনা সাপেক্ষে',
      fee: 'আলোচনা সাপেক্ষে',
      feeShort: 'আলোচনা সাপেক্ষে',
      negotiable: true,
      priceLabel: 'হোম টিউটর ফি',
      priceVal: 'আলোচনা সাপেক্ষে',
      priceSub: '(শিক্ষার্থীর বাসায় গিয়ে প্রশিক্ষকের মাধ্যমে হাতের লেখা প্রশিক্ষণ — আলোচনা সাপেক্ষে)',
      namePlaceholder: 'শিক্ষার্থী বা অভিভাবকের নাম',
      classPlaceholder: 'শিক্ষার্থীর বয়স / শ্রেণি ও সংখ্যা',
      addressPlaceholder: 'বাসার পূর্ণ ঠিকানা (বাসা/রোড, এলাকা, শহর)',
      submitLabel: 'হোম টিউটর আবেদন জমা দিন',
      note: 'ফি আলোচনা সাপেক্ষে — আবেদন জমা দিলে আমাদের টিম কল করে টিউটর ও ফি চূড়ান্ত করবে।',
      batches: [
        'হোম টিউটর — শিক্ষার্থীর বাসায় ব্যক্তিগত প্রশিক্ষণ',
        'হোম টিউটর — সময় ও ফি আলোচনা সাপেক্ষে',
      ],
    },
  };

  const enrollForm = document.getElementById('enrollForm');
  const submitBtn = document.getElementById('enrollSubmitBtn');
  const successBox = document.getElementById('enrollSuccess');
  const receiptIdEl = document.getElementById('receiptId');
  const receiptSummaryEl = document.getElementById('receiptSummary');
  const receiptWaBtn = document.getElementById('receiptWaBtn');
  const resetEnrollBtn = document.getElementById('resetEnrollBtn');
  const serviceTypeInput = document.getElementById('serviceType');
  const servicePickBtns = Array.from(document.querySelectorAll('#servicePickerGrid [data-service-pick]'));
  const enrollModalTitleEl = document.getElementById('enrollModalTitle');
  const enrollPriceLabelEl = document.getElementById('enrollPriceLabel');
  const enrollPriceValEl = document.getElementById('enrollPriceVal');
  const enrollPriceSubEl = document.getElementById('enrollPriceSub');
  const enrollFeeBadgeEl = document.getElementById('enrollServiceFeeBadge');
  const enrollFormNoteEl = document.getElementById('enrollFormNote');
  const dateRangeGroupEl = document.getElementById('serviceDateRangeGroup');
  const startDateInput = document.getElementById('serviceStartDate');
  const endDateInput = document.getElementById('serviceEndDate');
  const dateDurationEl = document.getElementById('serviceDateDuration');

  let activeServiceKey = 'online';

  const BN_MONTHS = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
  ];

  function enDigitsToBn(val) {
    const bn = '০১২৩৪৫৬৭৮৯';
    return String(val).replace(/\d/g, (d) => bn[Number(d)]);
  }

  function formatDateBD(isoYmd) {
    if (!isoYmd || !/^\d{4}-\d{2}-\d{2}$/.test(isoYmd)) return '';
    const [y, m, d] = isoYmd.split('-').map(Number);
    const monthName = BN_MONTHS[m - 1] || enDigitsToBn(m);
    return `${enDigitsToBn(d)} ${monthName} ${enDigitsToBn(y)}`;
  }

  function toIsoYmd(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function calcDateRangeSummary() {
    const s = startDateInput?.value || '';
    const e = endDateInput?.value || '';
    if (!s || !e) return { valid: false, days: 0, text: '' };
    const sd = new Date(`${s}T00:00:00`);
    const ed = new Date(`${e}T00:00:00`);
    const diffDays = Math.round((ed - sd) / 86400000) + 1;
    if (!Number.isFinite(diffDays) || diffDays < 1) {
      return { valid: false, days: diffDays, text: '' };
    }
    const text = `${formatDateBD(s)} → ${formatDateBD(e)} (${enDigitsToBn(diffDays)} দিন)`;
    return { valid: true, days: diffDays, text };
  }

  function updateDateDurationUI() {
    if (!dateDurationEl) return;
    if (startDateInput?.value && endDateInput) {
      endDateInput.min = startDateInput.value;
    }
    const info = calcDateRangeSummary();
    if (info.valid) {
      dateDurationEl.hidden = false;
      dateDurationEl.textContent = `নির্বাচিত ফ্রি টাইম: ${info.text}`;
      setFieldError('serviceDateRange', '');
    } else {
      dateDurationEl.hidden = true;
      dateDurationEl.textContent = '';
    }
  }

  // Set sensible minimum date (today in local timezone)
  const todayIso = toIsoYmd(new Date());
  if (startDateInput) startDateInput.min = todayIso;
  if (endDateInput) endDateInput.min = todayIso;
  startDateInput?.addEventListener('change', updateDateDurationUI);
  endDateInput?.addEventListener('change', updateDateDurationUI);

  document.querySelectorAll('[data-date-days]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const days = Number(btn.getAttribute('data-date-days')) || 24;
      if (!startDateInput || !endDateInput) return;
      const base = startDateInput.value ? new Date(`${startDateInput.value}T00:00:00`) : new Date();
      if (!startDateInput.value) startDateInput.value = toIsoYmd(base);
      const end = new Date(base.getTime() + (days - 1) * 86400000);
      endDateInput.value = toIsoYmd(end);
      updateDateDurationUI();
    });
  });

  function serviceRequiresDateRange() {
    return Boolean(dateRangeGroupEl && startDateInput && endDateInput);
  }

  function setActiveService(key, preferredBatch) {
    const cfg = SERVICE_CONFIGS[key] || SERVICE_CONFIGS.online;
    activeServiceKey = SERVICE_CONFIGS[key] ? key : 'online';
    if (serviceTypeInput) serviceTypeInput.value = activeServiceKey;

    servicePickBtns.forEach((btn) => {
      const isMatch = btn.getAttribute('data-service-pick') === activeServiceKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    if (enrollModalTitleEl) enrollModalTitleEl.textContent = cfg.modalTitle;
    if (enrollPriceLabelEl) enrollPriceLabelEl.textContent = cfg.priceLabel;
    if (enrollPriceValEl) enrollPriceValEl.textContent = cfg.priceVal;
    if (enrollPriceSubEl) enrollPriceSubEl.textContent = cfg.priceSub;
    if (enrollFormNoteEl) enrollFormNoteEl.textContent = cfg.note;

    if (enrollFeeBadgeEl) {
      enrollFeeBadgeEl.classList.toggle('is-negotiable', cfg.negotiable);
      enrollFeeBadgeEl.innerHTML = `<span>নির্বাচিত: <strong>${cfg.title}</strong></span><span class="service-fee-pill-val">${cfg.feeShort}</span>`;
    }

    const showDates = serviceRequiresDateRange(activeServiceKey);
    if (dateRangeGroupEl) {
      dateRangeGroupEl.hidden = !showDates;
      if (!showDates) setFieldError('serviceDateRange', '');
    }

    const nameEl = document.getElementById('guardianName');
    const classEl = document.getElementById('studentClass');
    const addrEl = document.getElementById('address');
    if (nameEl) nameEl.placeholder = cfg.namePlaceholder;
    if (classEl) classEl.placeholder = cfg.classPlaceholder;
    if (addrEl) addrEl.placeholder = cfg.addressPlaceholder;

    if (batchSelect) {
      batchSelect.innerHTML = '';
      cfg.batches.forEach((optText) => {
        const opt = document.createElement('option');
        opt.value = optText;
        opt.textContent = optText;
        batchSelect.appendChild(opt);
      });
      if (preferredBatch && cfg.batches.includes(preferredBatch)) {
        batchSelect.value = preferredBatch;
      }
    }

    if (submitBtn) {
      const span = submitBtn.querySelector('span');
      if (span) span.textContent = cfg.submitLabel;
      else submitBtn.textContent = cfg.submitLabel;
    }
  }

  servicePickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-service-pick') || 'online';
      setActiveService(key);
    });
  });

  // Service Cards -> Instantly open form modal pre-selected to that exact service
  document.querySelectorAll('[data-open-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-open-service') || 'online';
      setActiveService(key);
      if (enrollForm && successBox && !successBox.hidden) {
        enrollForm.hidden = false;
        successBox.hidden = true;
      }
      if (enrollModalShell) openFormModal(enrollModalShell);
    });
  });

  // Ensure pricing section batch cards keep syncing with the Online service
  batchCards.forEach((card) => {
    card.addEventListener('click', () => {
      const val = card.dataset.batchValue;
      setActiveService('online', val);
    });
  });

  const defaultServiceKey = document.body?.dataset?.defaultService || 'online';
  setActiveService(defaultServiceKey);

  function bnToEn(str) {
    const bn = '০১২৩৪৫৬৭৮৯';
    return String(str || '').replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
  }

  function normalizeBDPhone(raw) {
    let d = bnToEn(raw).replace(/[^\d]/g, '');
    if (d.startsWith('880') && d.length === 13) d = '0' + d.slice(3);
    else if (d.startsWith('1') && d.length === 10) d = '0' + d;
    return d;
  }

  function setFieldError(name, msg) {
    const input = document.getElementById(name);
    const errEl = document.getElementById(`err-${name}`);
    if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (errEl) {
      errEl.textContent = msg || '';
      errEl.classList.toggle('visible', Boolean(msg));
    }
  }

  ['guardianName', 'phone', 'address', 'studentClass'].forEach((field) => {
    document.getElementById(field)?.addEventListener('input', () => setFieldError(field, ''));
  });

  function showReceipt(record, whatsappUrl) {
    if (!enrollForm || !successBox) return;
    enrollForm.hidden = true;
    successBox.hidden = false;
    if (receiptIdEl) receiptIdEl.textContent = `রেজিস্ট্রেশন আইডি: ${record.id}`;
    if (receiptSummaryEl) {
      receiptSummaryEl.innerHTML = '';
      const rows = [
        ['সার্ভিস', record.serviceName || 'অনলাইন হাতের লেখা প্রশিক্ষণ'],
        ['নাম / প্রতিষ্ঠান', record.guardianName],
        ['মোবাইল নম্বর', record.phone],
        ['শ্রেণি / শিক্ষার্থী', record.studentClass],
        ['ব্যাচ / বিবরণ', record.batchDisplay || record.batch],
      ];
      if (record.dateRangeText) rows.push(['নির্ধারিত তারিখ', record.dateRangeText]);
      rows.push(['ঠিকানা', record.address]);
      rows.push(['ফি / মূল্য', record.fee || 'আলোচনা সাপেক্ষে']);
      rows.forEach(([k, v]) => {
        const div = document.createElement('div');
        const strong = document.createElement('strong');
        strong.textContent = k + ': ';
        div.appendChild(strong);
        div.appendChild(document.createTextNode(v));
        receiptSummaryEl.appendChild(div);
      });
    }
    if (receiptWaBtn) receiptWaBtn.href = whatsappUrl;
    if (enrollModalShell?.classList.contains('is-modal-open')) {
      const card = document.getElementById('enrollCard');
      if (card) card.scrollTop = 0;
    } else {
      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  enrollForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const cfg = SERVICE_CONFIGS[activeServiceKey] || SERVICE_CONFIGS.online;
    const guardianName = (document.getElementById('guardianName')?.value || '').trim();
    const rawPhone = (document.getElementById('phone')?.value || '').trim();
    const phone = normalizeBDPhone(rawPhone);
    const address = (document.getElementById('address')?.value || '').trim();
    const studentClass = (document.getElementById('studentClass')?.value || '').trim();
    const rawBatch = document.getElementById('batch')?.value || cfg.batches[0];
    const needsDates = serviceRequiresDateRange(activeServiceKey);
    const dateInfo = needsDates ? calcDateRangeSummary() : { valid: true, text: '' };

    let hasError = false;
    if (guardianName.length < 2) {
      setFieldError('guardianName', 'নাম বা প্রতিষ্ঠানের নাম লিখুন');
      hasError = true;
    } else setFieldError('guardianName', '');

    if (!/^01[3-9]\d{8}$/.test(phone)) {
      setFieldError('phone', 'সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)');
      hasError = true;
    } else setFieldError('phone', '');

    if (address.length < 5) {
      setFieldError('address', 'পূর্ণ ঠিকানা লিখুন');
      hasError = true;
    } else setFieldError('address', '');

    if (studentClass.length < 1) {
      setFieldError('studentClass', 'শ্রেণি বা শিক্ষার্থী সংখ্যা লিখুন');
      hasError = true;
    } else setFieldError('studentClass', '');

    if (needsDates) {
      if (!startDateInput?.value || !endDateInput?.value) {
        setFieldError('serviceDateRange', 'শুরুর তারিখ ও শেষের তারিখ নির্বাচন করুন');
        hasError = true;
      } else if (!dateInfo.valid) {
        setFieldError('serviceDateRange', 'শেষের তারিখ অবশ্যই শুরুর তারিখের সমান বা পরের হতে হবে');
        hasError = true;
      } else {
        setFieldError('serviceDateRange', '');
      }
    }

    if (hasError) {
      const firstInvalid = enrollForm.querySelector('[aria-invalid="true"]') || (needsDates && !dateInfo.valid ? startDateInput : null);
      firstInvalid?.focus();
      return;
    }

    const taggedBatch = dateInfo.text
      ? `${cfg.tag} ${rawBatch} | তারিখ: ${dateInfo.text}`
      : `${cfg.tag} ${rawBatch}`;

    if (submitBtn) {
      submitBtn.disabled = true;
      const span = submitBtn.querySelector('span');
      if (span) span.textContent = 'আবেদন জমা হচ্ছে...';
      else submitBtn.textContent = 'আবেদন জমা হচ্ছে...';
    }

    const WHATSAPP_NUMBER = '8801799903131';
    // Live Google Apps Script Web App URL (writes to Course/Services & Book Google Sheets + emails almadinahandwriting@gmail.com)
    const SHEET_WEBHOOK_URL =
      window.AL_MADINA_SHEET_WEBHOOK ||
      'https://script.google.com/macros/s/AKfycbzTQiHnA7w5aU7COyYGCTrq0UTEJmsc8YbTP2-YocHwc1WxY-rHahUX7vhQkpqp8QlodQ/exec';

    async function postToGoogleSheet(dataPayload) {
      if (!SHEET_WEBHOOK_URL) return false;
      try {
        await fetch(SHEET_WEBHOOK_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(dataPayload),
        });
        return true;
      } catch {
        return false;
      }
    }

    const randBuf = new Uint32Array(1);
    let randNum;
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(randBuf);
      randNum = 1000 + (randBuf[0] % 9000);
    } else {
      randNum = Math.floor(1000 + Math.random() * 9000);
    }
    const id = `${cfg.idPrefix}-${randNum}`;
    const record = {
      type: 'enrollment',
      serviceType: activeServiceKey,
      serviceName: cfg.title,
      id,
      guardianName,
      phone,
      address,
      studentClass,
      batch: taggedBatch,
      batchDisplay: rawBatch,
      dateRangeText: dateInfo.text,
      fee: cfg.fee,
      status: 'নতুন',
      createdAt: new Date().toISOString(),
    };

    try {
      const saved = JSON.parse(localStorage.getItem('amh_enrollments') || '[]');
      saved.unshift(record);
      localStorage.setItem('amh_enrollments', JSON.stringify(saved.slice(0, 20)));
    } catch {}

    await postToGoogleSheet(record);

    const waText =
      `আসসালামু আলাইকুম, আল মদিনা একাডেমির "${cfg.title}" কার্যক্রমের জন্য আবেদন করেছি।\n` +
      `রেজিস্ট্রেশন আইডি: ${id}\n` +
      `নাম/প্রতিষ্ঠান: ${guardianName}\n` +
      `মোবাইল: ${phone}\n` +
      `শ্রেণি/শিক্ষার্থী: ${studentClass}\n` +
      `ব্যাচ/ধরন: ${rawBatch}\n` +
      (dateInfo.text ? `সম্ভাব্য তারিখ: ${dateInfo.text}\n` : '') +
      `ফি: ${cfg.fee}\n` +
      `ঠিকানা: ${address}`;
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

    try {
      showReceipt(record, whatsappUrl);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        const span = submitBtn.querySelector('span');
        if (span) span.textContent = cfg.submitLabel;
        else submitBtn.textContent = cfg.submitLabel;
      }
    }
  });

  resetEnrollBtn?.addEventListener('click', () => {
    if (!enrollForm || !successBox) return;
    enrollForm.reset();
    setActiveService(activeServiceKey);
    enrollForm.hidden = false;
    successBox.hidden = true;
    document.getElementById('guardianName')?.focus();
  });

  /* ========================================================================
     11. 5-Book Product Store (100 BDT each / 400 BDT All 5 Combo Package)
         + Instant Order Form Modal + 1-Tap Cancel Controls + Google Sheet Sync
     ======================================================================== */
  const bookCards = Array.from(document.querySelectorAll('#booksGrid .book-card'));
  const bookComboCard = document.getElementById('bookComboCard');
  const selectAllBooksBtn = document.getElementById('selectAllBooksBtn');
  const bookOrderForm = document.getElementById('bookOrderForm');
  const bookOrderBox = document.getElementById('bookOrderBox');
  const bookSelectedLabel = document.getElementById('bookSelectedLabel');
  const bookSelectedChips = document.getElementById('bookSelectedChips');
  const bookTotalPriceEl = document.getElementById('bookTotalPrice');
  const bookOrderSubmitBtn = document.getElementById('bookOrderSubmitBtn');
  const bookOrderSuccess = document.getElementById('bookOrderSuccess');
  const bookReceiptId = document.getElementById('bookReceiptId');
  const bookReceiptSummary = document.getElementById('bookReceiptSummary');
  const bookReceiptWaBtn = document.getElementById('bookReceiptWaBtn');
  const resetBookOrderBtn = document.getElementById('resetBookOrderBtn');
  const bookCartFloat = document.getElementById('bookCartFloat');
  const bookCartFloatText = document.getElementById('bookCartFloatText');
  const bookCartFloatClearBtn = document.getElementById('bookCartFloatClearBtn');
  const bookCartFloatOpenBtn = document.getElementById('bookCartFloatOpenBtn');

  function enToBnDigits(num) {
    const bn = '০১২৩৪৫৬৭৮৯';
    return String(num).replace(/\d/g, (d) => bn[Number(d)]);
  }

  function getSelectedBooks() {
    const origin = window.location.origin || 'https://almadinahandwriting-sys.github.io';
    return bookCards
      .filter((c) => c.classList.contains('selected'))
      .map((c) => {
        const imgEl = c.querySelector('.book-cover-btn img');
        const imgPath = (imgEl?.getAttribute('src') || '/assets/books/book_bangla_thumb.webp').replace('_thumb.webp', '_s.jpg');
        return {
          id: c.dataset.bookId || '',
          name: c.dataset.bookName || '',
          shortName: c.dataset.bookShort || (c.dataset.bookName || '').replace(' সুন্দর করার কলা-কৌশল', ''),
          price: Number(c.dataset.bookPrice) || 100,
          imageUrl: imgPath.startsWith('http') ? imgPath : `${origin}${imgPath}`,
        };
      });
  }

  function calcBookPricing(selected) {
    const count = selected.length;
    if (count === 0) {
      return { count: 0, total: 0, isPackage: false, label: 'কোনো বই নির্বাচিত নেই — নিচের বইয়ের নামে ক্লিক করে বেছে নিন' };
    }
    if (count === bookCards.length && bookCards.length === 5) {
      return {
        count,
        total: 400,
        isPackage: true,
        label: 'নির্বাচিত: ৫টি বইয়ের ফুল প্যাকেজ (১০০৳ সাশ্রয়!)',
      };
    }
    const total = count * 100;
    return {
      count,
      total,
      isPackage: false,
      label: `নির্বাচিত: ${enToBnDigits(count)}টি বই (প্রতিটি ১০০৳)`,
    };
  }

  function openBookOrderInstant() {
    if (!bookOrderModalShell) return;
    if (bookOrderForm && bookOrderSuccess && !bookOrderSuccess.hidden) {
      bookOrderForm.hidden = false;
      bookOrderSuccess.hidden = true;
    }
    openFormModal(bookOrderModalShell);
  }

  function syncBookCartFloat() {
    if (!bookCartFloat) return;
    const selected = getSelectedBooks();
    const pricing = calcBookPricing(selected);
    const anyModalOpen = formModalShells.some((s) => s.classList.contains('is-modal-open'));
    const show = pricing.count > 0 && !anyModalOpen;
    bookCartFloat.hidden = !show;
    document.body.classList.toggle('has-book-cart', show);
    if (show && bookCartFloatText) {
      bookCartFloatText.textContent = pricing.isPackage
        ? `৫টি বই প্যাকেজ • ৪০০ টাকা`
        : `${enToBnDigits(pricing.count)}টি বই নির্বাচিত • ${enToBnDigits(pricing.total)} টাকা`;
    }
  }
  window.__syncBookCartFloat = syncBookCartFloat;

  function updateBookStoreUI() {
    if (!bookCards.length) return;
    bookCards.forEach((card) => {
      const isSelected = card.classList.contains('selected');
      const btn = card.querySelector('.book-select-btn');
      if (btn) {
        btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        btn.textContent = isSelected ? '✕ বাতিল করুন' : '+ অর্ডার করুন (১০০৳)';
      }
    });

    const selected = getSelectedBooks();
    const pricing = calcBookPricing(selected);

    if (bookComboCard) {
      bookComboCard.classList.toggle('is-all-selected', pricing.isPackage);
    }
    if (selectAllBooksBtn) {
      selectAllBooksBtn.textContent = pricing.isPackage
        ? '✕ প্যাকেজ বাতিল করুন'
        : 'ফুল প্যাকেজ অর্ডার (৪০০৳)';
    }

    if (bookSelectedLabel) bookSelectedLabel.textContent = pricing.label;
    if (bookTotalPriceEl) bookTotalPriceEl.textContent = `${enToBnDigits(pricing.total)} টাকা`;
    if (bookOrderSubmitBtn) {
      bookOrderSubmitBtn.textContent =
        pricing.count > 0
          ? `বই অর্ডার কনফার্ম করুন (${enToBnDigits(pricing.total)} টাকা)`
          : 'বই নির্বাচন করে অর্ডার কনফার্ম করুন';
    }

    if (bookSelectedChips) {
      bookSelectedChips.innerHTML = '';
      bookCards.forEach((card) => {
        const isSelected = card.classList.contains('selected');
        const shortName = card.dataset.bookShort || (card.dataset.bookName || '').replace(' সুন্দর করার কলা-কৌশল', '');
        const chipBtn = document.createElement('button');
        chipBtn.type = 'button';
        chipBtn.className = 'book-chip-toggle' + (isSelected ? ' is-selected' : '');
        chipBtn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        if (isSelected) {
          chipBtn.title = `${shortName} বাতিল করুন`;
          chipBtn.innerHTML = `<span>✓ ${shortName}</span><span class="chip-x" aria-hidden="true">×</span>`;
        } else {
          chipBtn.title = `${shortName} যোগ করুন`;
          chipBtn.textContent = `+ ${shortName}`;
        }
        chipBtn.addEventListener('click', () => {
          card.classList.toggle('selected');
          updateBookStoreUI();
        });
        bookSelectedChips.appendChild(chipBtn);
      });
    }

    if (pricing.count > 0) setFieldError('bookItems', '');
    syncBookCartFloat();
  }

  bookCards.forEach((card) => {
    const selectBtn = card.querySelector('.book-select-btn');
    selectBtn?.addEventListener('click', () => {
      const wasSelected = card.classList.contains('selected');
      if (wasSelected) {
        card.classList.remove('selected');
        updateBookStoreUI();
      } else {
        card.classList.add('selected');
        updateBookStoreUI();
        openBookOrderInstant();
      }
    });

    const cancelBadge = card.querySelector('.book-cancel-badge');
    cancelBadge?.addEventListener('click', (e) => {
      e.stopPropagation();
      card.classList.remove('selected');
      updateBookStoreUI();
    });
  });

  selectAllBooksBtn?.addEventListener('click', () => {
    const allSelected = bookCards.every((c) => c.classList.contains('selected'));
    if (allSelected) {
      bookCards.forEach((c) => c.classList.remove('selected'));
      updateBookStoreUI();
    } else {
      bookCards.forEach((c) => c.classList.add('selected'));
      updateBookStoreUI();
      openBookOrderInstant();
    }
  });

  document.getElementById('bookPickAllBtn')?.addEventListener('click', () => {
    bookCards.forEach((c) => c.classList.add('selected'));
    updateBookStoreUI();
  });

  document.getElementById('bookClearAllBtn')?.addEventListener('click', () => {
    bookCards.forEach((c) => c.classList.remove('selected'));
    updateBookStoreUI();
  });

  bookCartFloatOpenBtn?.addEventListener('click', () => {
    openBookOrderInstant();
  });

  bookCartFloatClearBtn?.addEventListener('click', () => {
    bookCards.forEach((c) => c.classList.remove('selected'));
    updateBookStoreUI();
  });

  ['bookCustomerName', 'bookPhone', 'bookAddress'].forEach((field) => {
    document.getElementById(field)?.addEventListener('input', () => setFieldError(field, ''));
  });

  updateBookStoreUI();

  bookOrderForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const selected = getSelectedBooks();
    const pricing = calcBookPricing(selected);
    const customerName = (document.getElementById('bookCustomerName')?.value || '').trim();
    const rawPhone = (document.getElementById('bookPhone')?.value || '').trim();
    const phone = normalizeBDPhone(rawPhone);
    const address = (document.getElementById('bookAddress')?.value || '').trim();
    const note = (document.getElementById('bookNote')?.value || '').trim();

    let hasError = false;
    if (pricing.count === 0) {
      setFieldError('bookItems', 'অনুগ্রহ করে উপর থেকে অন্তত ১টি বই নির্বাচন করুন');
      hasError = true;
    } else setFieldError('bookItems', '');

    if (customerName.length < 2) {
      setFieldError('bookCustomerName', 'আপনার নাম লিখুন');
      hasError = true;
    } else setFieldError('bookCustomerName', '');

    if (!/^01[3-9]\d{8}$/.test(phone)) {
      setFieldError('bookPhone', 'সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)');
      hasError = true;
    } else setFieldError('bookPhone', '');

    if (address.length < 5) {
      setFieldError('bookAddress', 'পূর্ণ ডেলিভারি ঠিকানা লিখুন');
      hasError = true;
    } else setFieldError('bookAddress', '');

    if (hasError) {
      const firstInvalid = bookOrderForm.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    if (bookOrderSubmitBtn) {
      bookOrderSubmitBtn.disabled = true;
      bookOrderSubmitBtn.textContent = 'অর্ডার জমা হচ্ছে...';
    }

    const randBuf = new Uint32Array(1);
    const randNum =
      window.crypto && window.crypto.getRandomValues
        ? (window.crypto.getRandomValues(randBuf), 1000 + (randBuf[0] % 9000))
        : Math.floor(1000 + Math.random() * 9000);
    const orderId = `AMB-2026-${randNum}`;
    const orderTypeLabel = pricing.isPackage
      ? 'সম্পূর্ণ ৫টি বইয়ের প্যাকেজ (৪০০ টাকা)'
      : `আলাদা বই (${enToBnDigits(pricing.count)}টি × ১০০ টাকা)`;
    const booksListText = selected.map((b) => b.name).join(', ');

    const orderRecord = {
      type: 'book_order',
      id: orderId,
      customerName,
      phone,
      address,
      orderType: orderTypeLabel,
      books: booksListText,
      bookImages: selected.map((b) => b.imageUrl),
      primaryImageUrl: selected[0]?.imageUrl || '',
      quantity: pricing.count,
      totalPrice: `${enToBnDigits(pricing.total)} টাকা`,
      totalNumeric: pricing.total,
      note: note || '-',
      status: 'নতুন অর্ডার',
      createdAt: new Date().toISOString(),
    };

    try {
      const saved = JSON.parse(localStorage.getItem('amh_book_orders') || '[]');
      saved.unshift(orderRecord);
      localStorage.setItem('amh_book_orders', JSON.stringify(saved.slice(0, 20)));
    } catch {}

    const webhookUrl =
      window.AL_MADINA_SHEET_WEBHOOK ||
      'https://script.google.com/macros/s/AKfycbzTQiHnA7w5aU7COyYGCTrq0UTEJmsc8YbTP2-YocHwc1WxY-rHahUX7vhQkpqp8QlodQ/exec';
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(orderRecord),
        });
      } catch {}
    }

    const waText =
      `আসসালামু আলাইকুম, আল মদিনা একাডেমি থেকে হাতের লেখা প্রশিক্ষণ বই অর্ডার করতে চাই।\n` +
      `অর্ডার আইডি: ${orderId}\n` +
      `নাম: ${customerName}\n` +
      `মোবাইল: ${phone}\n` +
      `অর্ডারের ধরন: ${orderTypeLabel}\n` +
      `বইসমূহ: ${booksListText}\n` +
      `মোট মূল্য: ${enToBnDigits(pricing.total)} টাকা (ক্যাশ অন ডেলিভারি)\n` +
      `ঠিকানা: ${address}` +
      (note ? `\nনোট: ${note}` : '');
    const waUrl = `https://wa.me/8801799903131?text=${encodeURIComponent(waText)}`;

    try {
      bookOrderForm.hidden = true;
      if (bookOrderSuccess) bookOrderSuccess.hidden = false;
      if (bookReceiptId) bookReceiptId.textContent = `অর্ডার আইডি: ${orderId}`;
      if (bookReceiptSummary) {
        bookReceiptSummary.innerHTML = '';
        [
          ['নাম', customerName],
          ['মোবাইল নম্বর', phone],
          ['অর্ডার', orderTypeLabel],
          ['বইসমূহ', booksListText],
          ['মোট মূল্য', `${enToBnDigits(pricing.total)} টাকা (ক্যাশ অন ডেলিভারি)`],
          ['ঠিকানা', address],
        ].forEach(([k, v]) => {
          const div = document.createElement('div');
          const strong = document.createElement('strong');
          strong.textContent = `${k}: `;
          div.appendChild(strong);
          div.appendChild(document.createTextNode(v));
          bookReceiptSummary.appendChild(div);
        });
      }
      if (bookReceiptWaBtn) bookReceiptWaBtn.href = waUrl;
      bookOrderSuccess?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      if (bookOrderSubmitBtn) {
        bookOrderSubmitBtn.disabled = false;
        updateBookStoreUI();
      }
    }
  });

  resetBookOrderBtn?.addEventListener('click', () => {
    if (!bookOrderForm || !bookOrderSuccess) return;
    bookOrderForm.reset();
    bookOrderForm.hidden = false;
    bookOrderSuccess.hidden = true;
    updateBookStoreUI();
    document.getElementById('bookCustomerName')?.focus();
  });
})();
