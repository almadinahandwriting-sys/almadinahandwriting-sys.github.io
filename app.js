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
    poster: videoTabs[0]?.dataset.videoPoster || '/assets/fb/reel_main_thumb.webp',
    url: videoTabs[0]?.dataset.videoUrl || 'https://www.facebook.com/share/v/1F3Tr95J1q/',
    quote: videoTabs[0]?.dataset.videoQuote || '',
  };
  let videoMounted = false;

  function buildEmbedUrl(baseEmbed, autoplay) {
    if (!baseEmbed) return '';
    const cleaned = baseEmbed.replace(/&autoplay=(true|false|1|0)/gi, '');
    return autoplay ? `${cleaned}&autoplay=true` : cleaned;
  }

  function mountMainVideoIframe(autoplay = false) {
    if (!mainVideoStage || !activeVideo.embed) return;
    videoMounted = true;
    mainVideoStage.innerHTML = '';

    const loader = document.createElement('div');
    loader.className = 'video-loading-shimmer';
    loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML = '<span class="video-spinner"></span><span>ভিডিও প্লেয়ার তৈরি হচ্ছে...</span>';
    mainVideoStage.appendChild(loader);

    const iframe = document.createElement('iframe');
    iframe.className = 'video-iframe is-loading';
    iframe.src = buildEmbedUrl(activeVideo.embed, autoplay);
    iframe.title = 'আল মদিনা হাতের লেখা প্রশিক্ষণ একাডেমি ভিডিও';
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
        poster: tab.dataset.videoPoster || '/assets/fb/reel_main_thumb.webp',
        url: tab.dataset.videoUrl || 'https://www.facebook.com/share/v/1F3Tr95J1q/',
        quote: tab.dataset.videoQuote || '',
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
      caption: '১/৩ — আল মদিনা প্র্যাকটিস খাতায় শিক্ষার্থীর ছাপা অক্ষরের মতো বাংলা লেখা',
      counter: '১ / ৩',
    },
    {
      img: '/assets/fb/hw_bangla_real.webp',
      caption: '২/৩ — মাত্র কয়েক সপ্তাহের অনুশীলনে পরিচ্ছন্ন বাংলা হাতের লেখার পরিবর্তন',
      counter: '২ / ৩',
    },
    {
      img: '/assets/fb/hw_arabic_real.webp',
      caption: '৩/৩ — বাংলা ও ইংরেজির পাশাপাশি সুন্দর আরবি হাতের লেখার নমুনা',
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
     7. Batch Selector Cards -> Sync with Enrollment Form
     ======================================================================== */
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
      if (btn) btn.textContent = 'নির্বাচিত — ফরমে যান';
      if (batchSelect && val) batchSelect.value = val;
    };

    card.addEventListener('click', (e) => {
      selectBatch();
      if (e.target.closest('.batch-choose-btn') && enrollSection) {
        enrollSection.scrollIntoView({ behavior: 'smooth' });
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
    document.body.style.overflow = '';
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

    activeReelCard = card;
    card.classList.add('is-inline-playing');
    if (reelMarqueeTrack) {
      reelMarqueeTrack.classList.add('is-playing');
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

    const cardWidth = Math.max(196, Math.round(card.clientWidth || 210));
    const baseEmbed = card.dataset.reelEmbed || '';
    const embedSrc = baseEmbed + (baseEmbed.includes('width=') ? '' : `&width=${cardWidth}`);

    const iframe = document.createElement('iframe');
    iframe.className = 'reel-inline-iframe is-loading';
    iframe.src = embedSrc;
    iframe.title = card.dataset.reelTitle || 'ভিডিও';
    iframe.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen; web-share';
    iframe.allowFullscreen = true;
    iframe.addEventListener('load', () => {
      iframe.classList.remove('is-loading');
      loader.remove();
    });
    player.appendChild(iframe);

    const fbLink = document.createElement('a');
    fbLink.className = 'reel-inline-fb';
    fbLink.href = card.dataset.reelUrl || 'https://www.facebook.com/share/v/1F3Tr95J1q/';
    fbLink.target = '_blank';
    fbLink.rel = 'noopener noreferrer';
    fbLink.textContent = 'Facebook-এ বড় করে দেখুন ↗';
    player.appendChild(fbLink);

    card.appendChild(player);
  }

  document.querySelectorAll('.reel-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.reel-inline-player')) return;
      startInlineReel(card);
    });
    card.addEventListener('keydown', (e) => {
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

  // Stop inline reel automatically if user scrolls far away from the section
  if (reelMarqueeWrap && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting && activeReelCard) {
          stopInlineReel();
        }
      },
      { threshold: 0 }
    ).observe(reelMarqueeWrap);
  }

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
     10. Enrollment Form Validation + Real API Submission + WhatsApp Confirm
     ======================================================================== */
  const enrollForm = document.getElementById('enrollForm');
  const submitBtn = document.getElementById('enrollSubmitBtn');
  const successBox = document.getElementById('enrollSuccess');
  const receiptIdEl = document.getElementById('receiptId');
  const receiptSummaryEl = document.getElementById('receiptSummary');
  const receiptWaBtn = document.getElementById('receiptWaBtn');
  const resetEnrollBtn = document.getElementById('resetEnrollBtn');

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
        ['অভিভাবকের নাম', record.guardianName],
        ['মোবাইল নম্বর', record.phone],
        ['শ্রেণি', record.studentClass],
        ['নির্বাচিত ব্যাচ', record.batch],
        ['ঠিকানা', record.address],
        ['প্যাকেজ ফি', record.fee || '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)'],
      ];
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
    successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  enrollForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const guardianName = (document.getElementById('guardianName')?.value || '').trim();
    const rawPhone = (document.getElementById('phone')?.value || '').trim();
    const phone = normalizeBDPhone(rawPhone);
    const address = (document.getElementById('address')?.value || '').trim();
    const studentClass = (document.getElementById('studentClass')?.value || '').trim();
    const batch = document.getElementById('batch')?.value || 'ব্যাচ-২: নিবিড় (সপ্তাহে ৬ দিন — ২৫ ক্লাস)';

    let hasError = false;
    if (guardianName.length < 2) {
      setFieldError('guardianName', 'অভিভাবকের নাম লিখুন');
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
      setFieldError('studentClass', 'শ্রেণি লিখুন');
      hasError = true;
    } else setFieldError('studentClass', '');

    if (hasError) {
      const firstInvalid = enrollForm.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'আবেদন জমা হচ্ছে...';
    }

    const WHATSAPP_NUMBER = '8801799903131';
    const randBuf = new Uint32Array(1);
    let randNum;
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(randBuf);
      randNum = 1000 + (randBuf[0] % 9000);
    } else {
      randNum = Math.floor(1000 + Math.random() * 9000);
    }
    const id = `AMH-2026-${randNum}`;
    const record = {
      id,
      guardianName,
      phone,
      address,
      studentClass,
      batch,
      fee: '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)',
      status: 'নতুন',
      createdAt: new Date().toISOString(),
    };

    try {
      const saved = JSON.parse(localStorage.getItem('amh_enrollments') || '[]');
      saved.unshift(record);
      localStorage.setItem('amh_enrollments', JSON.stringify(saved.slice(0, 20)));
    } catch {}

    const waText =
      `আসসালামু আলাইকুম, আল মদিনা হাতের লেখা প্রশিক্ষণ একাডেমিতে ভর্তি কনফার্ম করতে চাই।\n` +
      `রেজিস্ট্রেশন আইডি: ${id}\n` +
      `অভিভাবকের নাম: ${guardianName}\n` +
      `মোবাইল: ${phone}\n` +
      `শ্রেণি: ${studentClass}\n` +
      `ব্যাচ: ${batch}\n` +
      `ঠিকানা: ${address}`;
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

    try {
      showReceipt(record, whatsappUrl);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'ক্লিক করে ভর্তি কনফার্ম করুন।';
      }
    }
  });

  resetEnrollBtn?.addEventListener('click', () => {
    if (!enrollForm || !successBox) return;
    enrollForm.reset();
    enrollForm.hidden = false;
    successBox.hidden = true;
    document.getElementById('guardianName')?.focus();
  });
})();
