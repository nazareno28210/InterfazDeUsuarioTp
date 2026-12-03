// ==========================================================================
// capacitados.ar — Checkout Dinámico: Inputs Reales, Validaciones y Persistencia
// ==========================================================================

(function () {
  window.CapacitadosCheckoutActive = true;

  const STORAGE_KEY = 'capacitados_checkout_state';
  const COUPONS = {
    TDF10: { percent: 10, label: '10% OFF Tierra del Fuego' },
    CAPACITAR15: { percent: 15, label: '15% OFF Comunidad' },
    MIRGOR20: { percent: 20, label: '20% OFF Beca Alianza' }
  };

  function getState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveState(patch) {
    const next = { ...getState(), ...patch };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    return next;
  }

  function formatARS(num) {
    return '$ ' + Math.round(Number(num) || 0).toLocaleString('es-AR');
  }

  function setNodeText(nodeId, text) {
    const p = document.querySelector(`[data-node-id="${nodeId}"] p`);
    if (p && text !== undefined && text !== null) p.textContent = text;
  }

  // Renderiza un wizard 100% idéntico y responsive en Paso 1, Paso 2 y Paso 3
  function renderUnifiedWizard(activeStep, cursoId) {
    const stepperHost = document.querySelector('.checkout-stepper-modern');
    if (!stepperHost) return;
    const qs = cursoId ? `?id=${encodeURIComponent(cursoId)}` : '';

    const steps = [
      { num: 1, title: 'Datos del Alumno', href: `checkout-paso-1.html${qs}` },
      { num: 2, title: 'Medio de Pago', href: `checkout-paso-2.html${qs}` },
      { num: 3, title: 'Revisión y Confirmación', href: `checkout-paso-3.html${qs}` }
    ];

    const parts = [];
    steps.forEach((s, idx) => {
      const status = s.num < activeStep ? 'is-done' : s.num === activeStep ? 'is-active' : 'is-pending';
      const subText = s.num < activeStep ? 'Completado · Editar' : s.num === activeStep ? `Paso ${s.num} de 3` : 'Pendiente';
      const iconContent = s.num < activeStep ? '✓' : String(s.num);
      const tag = s.num < activeStep ? 'a' : 'div';
      const hrefAttr = s.num < activeStep ? `href="${s.href}"` : '';
      const clickClass = s.num < activeStep ? 'is-clickable' : '';

      parts.push(`
        <${tag} ${hrefAttr} class="unified-wizard-step ${status} ${clickClass}">
          <div class="unified-wizard-circle">${iconContent}</div>
          <div class="unified-wizard-meta">
            <span class="unified-wizard-sub">${subText}</span>
            <span class="unified-wizard-title">${s.title}</span>
          </div>
        </${tag}>`);

      if (idx < steps.length - 1) {
        const lineDone = s.num < activeStep ? 'is-done' : '';
        parts.push(`<div class="unified-wizard-line ${lineDone}" aria-hidden="true"></div>`);
      }
    });

    stepperHost.innerHTML = `<nav class="unified-wizard" aria-label="Progreso de inscripción"><div class="unified-wizard-track">${parts.join('')}</div></nav>`;
  }

  // Helper: reemplaza un contenedor de Figma [data-name="Input"] por un <input> real vacío
  function mountRealInput(nodeId, opts) {
    const box = document.querySelector(`[data-node-id="${nodeId}"]`);
    if (!box) return null;

    // Preservar el fondo absoluto del diseño
    const bgOverlay = box.querySelector('[aria-hidden="true"], [aria-hidden]');
    box.innerHTML = '';
    if (bgOverlay) box.appendChild(bgOverlay);

    const input = document.createElement('input');
    input.type = opts.type || 'text';
    input.id = opts.id;
    input.name = opts.id;
    input.placeholder = opts.placeholder || '';
    input.autocomplete = opts.autocomplete || 'off';
    if (opts.inputMode) input.inputMode = opts.inputMode;
    if (opts.maxLength) input.maxLength = opts.maxLength;
    input.value = opts.initialValue || '';
    input.style.cssText = [
      'position:relative',
      'z-index:2',
      'width:100%',
      'border:none',
      'outline:none',
      'background:transparent',
      "font-family:'Plus Jakarta Sans',sans-serif",
      'font-size:15px',
      'color:#141e1b',
      opts.uppercase ? 'text-transform:uppercase' : '',
      opts.letterSpacing ? `letter-spacing:${opts.letterSpacing}` : ''
    ].filter(Boolean).join(';');

    // Solo números estrictos (bloquea letras al escribir y al pegar)
    if (opts.digitsOnly) {
      input.addEventListener('keydown', (e) => {
        const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'];
        if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
        if (!/^[0-9]$/.test(e.key)) {
          e.preventDefault();
        }
      });
      input.addEventListener('input', () => {
        let digits = input.value.replace(/\D/g, '');
        if (opts.maxDigits) digits = digits.slice(0, opts.maxDigits);
        if (opts.formatter) {
          input.value = opts.formatter(digits);
        } else {
          input.value = digits;
        }
      });
    }

    input.addEventListener('input', () => {
      clearFieldError(box);
      if (opts.onChange) opts.onChange(input.value);
    });

    box.appendChild(input);
    return input;
  }

  function getErrorHost(box) {
    if (!box || !box.parentElement) return null;
    const parent = box.parentElement;
    // Si el padre directo es una fila horizontal (flex sin flex-col), insertar el error en el contenedor vertical padre
    const isRowFlex = parent.classList.contains('flex') && !parent.classList.contains('flex-col');
    return isRowFlex && parent.parentElement ? parent.parentElement : parent;
  }

  function showFieldError(inputEl, message) {
    if (!inputEl) return;
    const box = inputEl.closest('[data-name="Input"]') || inputEl.parentElement;
    if (!box) return;
    box.style.boxShadow = 'inset 0 0 0 2px #ba1a1a';
    const host = getErrorHost(box);
    if (!host) return;
    let err = host.querySelector('.checkout-field-error');
    if (!err) {
      err = document.createElement('p');
      err.className = 'checkout-field-error';
      err.style.cssText = "color:#ba1a1a;font-size:12px;font-weight:600;margin-top:4px;padding-left:12px;width:100%;font-family:'Plus Jakarta Sans',sans-serif;";
      host.appendChild(err);
    }
    err.textContent = message;
  }

  function clearFieldError(box) {
    if (!box) return;
    box.style.boxShadow = '';
    const host = getErrorHost(box);
    const err = host?.querySelector('.checkout-field-error');
    if (err) err.remove();
  }

  function formatCardNumber(digits) {
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function formatExpiry(digits) {
    if (!digits) return '';
    let d = digits;
    if (d.length === 1 && Number(d[0]) > 1) {
      d = '0' + d;
    }
    if (d.length >= 2) {
      let mm = Number(d.slice(0, 2));
      if (mm === 0) mm = 1;
      if (mm > 12) mm = 12;
      const mmStr = String(mm).padStart(2, '0');
      if (d.length === 2) return mmStr;
      return mmStr + '/' + d.slice(2, 4);
    }
    return d;
  }

  function detectCardBrand(digits) {
    if (digits.startsWith('4')) return 'Visa Crédito';
    if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
    if (/^3[47]/.test(digits)) return 'American Express';
    return 'Tarjeta de Crédito';
  }

  function setNodeImage(nodeId, imgPath, altText) {
    const img = document.querySelector(`[data-node-id="${nodeId}"] img`);
    if (img && imgPath) {
      img.src = `../${imgPath}`;
      img.style.objectFit = 'cover';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.left = '0';
      img.style.top = '0';
      if (altText) img.alt = altText;
    }
  }

  function hydrateCancelModal(curso, priceText) {
    setNodeText('59:10795', curso.titulo);
    setNodeText('59:10799', `${curso.institucion} · ${curso.ciudad}, Tierra del Fuego`);
    setNodeText('59:10809', priceText);
  }

  async function resolveSelectedCourse() {
    const fallback = {
      id: 'procesos-industriales-mirgor',
      titulo: 'Introducción a Procesos Industriales y Manufactura Electrónica',
      institucion: 'Fundación Mirgor',
      rubro: 'Industria & Manufactura',
      ciudad: 'Río Grande',
      modalidad: 'Presencial',
      badgeModalidad: 'PRESENCIAL',
      sede: 'Parque Industrial Río Grande (Planta Modelo)',
      duracion: '6 semanas',
      horario: '6 sem · Mar y Jue 18:00 a 20:30',
      cohorte: 'Cohorte Marzo 2027 (Río Grande)',
      inscriptos: 16,
      cupoMax: 24,
      precio: 32000,
      precioTexto: '$ 32.000',
      imagen: 'assets/14a8126b-8b29-4422-b708-43be6e030e2c.png',
      descripcion: 'Formación intensiva con práctica real.'
    };

    const params = new URLSearchParams(window.location.search);
    const savedState = getState();
    let storedId = null;
    try {
      storedId = localStorage.getItem('capacitados_selected_curso');
    } catch {}
    const id = params.get('id') || storedId || savedState.cursoId || fallback.id;

    let cursos = null;
    try {
      const res = await fetch('../data/cursos.json');
      if (res.ok) cursos = await res.json();
    } catch {}

    if (!Array.isArray(cursos) && Array.isArray(window.__CAPACITADOS_FALLBACK__?.cursos)) {
      cursos = window.__CAPACITADOS_FALLBACK__.cursos;
    }

    const found = (Array.isArray(cursos) && (cursos.find((c) => c.id === id) || cursos[0])) || fallback;
    try {
      localStorage.setItem('capacitados_selected_curso', found.id);
    } catch {}

    // Si el usuario cambió de curso, reiniciar totales/cupones del curso anterior
    if (savedState.cursoId && savedState.cursoId !== found.id) {
      saveState({
        cursoId: found.id,
        cursoTitulo: found.titulo,
        cursoInstitucion: found.institucion,
        precioBase: found.precio,
        discountPercent: 0,
        couponCode: '',
        totalFinal: found.precio
      });
    }

    return found;
  }

  // ========================================================================
  // PASO 1: Datos Personales (sin datos pre-rellenados)
  // ========================================================================
  function initPaso1(curso) {
    const saved = getState();
    const basePrice = curso.precio;
    const cuota3 = Math.round(basePrice / 3);
    const pct = Math.min(100, Math.max(8, Math.round(((curso.inscriptos || 16) / (curso.cupoMax || 24)) * 100)));

    // Actualizar resumen lateral completo con el curso seleccionado del JSON
    setNodeImage('39:9050', curso.imagen, curso.titulo);
    setNodeText('39:9055', `${curso.modalidad} · ${curso.ciudad}`);
    setNodeText('39:9058', `${curso.ciudad}, TDF`);
    setNodeText('39:9064', (curso.rubro || '').toUpperCase());
    setNodeText('39:9068', curso.titulo);
    const acadP = document.querySelector('[data-node-id="39:9073"] p');
    if (acadP) {
      acadP.innerHTML = `<span class="leading-[20.3px]">Academia: </span><span class="[word-break:break-word] font-['Liberation_Serif:Bold'] leading-[20.3px] not-italic">${curso.institucion}</span>`;
    }
    setNodeText('39:9081', `${curso.duracion} (${curso.horario || curso.modalidad})`);
    setNodeText('39:9086', curso.sede);
    setNodeText('39:9096', 'Certificado digital emitido por la institución con código QR');
    setNodeText('39:9102', basePrice > 0 ? `${formatARS(basePrice)} ARS` : 'Gratuito');
    setNodeText('39:9120', basePrice > 0 ? formatARS(basePrice) : 'Gratuito');
    const cuotaP = document.querySelector('[data-node-id="39:9127"] p');
    if (cuotaP) {
      cuotaP.textContent = basePrice > 0 ? `o 3 cuotas fijas de ${formatARS(cuota3)} ARS con Mercado Pago` : 'Sin cargo · 100% becado';
    }
    setNodeText('39:9133', `${curso.inscriptos || 16}/${curso.cupoMax || 24} inscriptos (${pct}%)`);
    const barEl = document.querySelector('[data-node-id="39:9135"]');
    if (barEl) barEl.style.right = `${100 - pct}%`;
    hydrateCancelModal(curso, basePrice > 0 ? `${formatARS(basePrice)} ARS` : 'Gratuito');

    const nombreInput = mountRealInput('39:8931', {
      id: 'checkout-nombre',
      type: 'text',
      placeholder: 'Ingresá tu nombre y apellido',
      autocomplete: 'name',
      initialValue: saved.nombre || ''
    });

    const dniInput = mountRealInput('39:8946', {
      id: 'checkout-dni',
      type: 'text',
      inputMode: 'numeric',
      digitsOnly: true,
      maxDigits: 8,
      placeholder: 'Solo números (ej: 38412980)',
      initialValue: saved.dni || ''
    });

    const cuilInput = mountRealInput('39:8958', {
      id: 'checkout-cuil',
      type: 'text',
      inputMode: 'numeric',
      digitsOnly: true,
      maxDigits: 11,
      placeholder: '11 dígitos sin guiones (ej: 20384129804)',
      initialValue: saved.cuil || ''
    });

    const emailInput = mountRealInput('39:8968', {
      id: 'checkout-email',
      type: 'email',
      placeholder: 'tu.correo@ejemplo.com',
      autocomplete: 'email',
      initialValue: saved.email || ''
    });

    const emailConfirmInput = mountRealInput('39:8977', {
      id: 'checkout-email-confirm',
      type: 'email',
      placeholder: 'Repetí tu correo electrónico',
      initialValue: saved.email || ''
    });

    const telInput = mountRealInput('39:8989', {
      id: 'checkout-telefono',
      type: 'tel',
      inputMode: 'numeric',
      digitsOnly: true,
      maxDigits: 15,
      placeholder: 'Solo números (ej: 2964614820)',
      autocomplete: 'tel',
      initialValue: saved.telefono || ''
    });

    // Validar y guardar al hacer clic en "Continuar a Medio de Pago"
    const continueBtn = document.querySelector('[data-node-id="39:9009"], a[data-name="Button"], [data-name="Button"]');
    const allBtns = Array.from(document.querySelectorAll('a, button, [data-name*="Button"]')).filter((el) =>
      (el.textContent || '').includes('Continuar a Medio de Pago')
    );

    allBtns.forEach((btn) => {
      btn.setAttribute('data-wired', 'true');
      btn.setAttribute('data-interactive', 'true');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        let valid = true;
        const nombre = (nombreInput?.value || '').trim();
        const dni = (dniInput?.value || '').replace(/\D/g, '');
        const cuil = (cuilInput?.value || '').replace(/\D/g, '');
        const email = (emailInput?.value || '').trim();
        const emailConfirm = (emailConfirmInput?.value || '').trim();
        const telefono = (telInput?.value || '').replace(/\D/g, '');

        if (nombre.length < 3) {
          showFieldError(nombreInput, 'Ingresá tu nombre y apellido completo.');
          valid = false;
        }
        if (dni.length < 7 || dni.length > 8) {
          showFieldError(dniInput, 'Ingresá un DNI válido de 7 u 8 dígitos.');
          valid = false;
        }
        if (cuil.length > 0 && cuil.length !== 11) {
          showFieldError(cuilInput, 'El CUIL/CUIT debe tener exactamente 11 números.');
          valid = false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          showFieldError(emailInput, 'Ingresá un correo electrónico válido.');
          valid = false;
        }
        if (emailConfirm !== email || !emailConfirm) {
          showFieldError(emailConfirmInput, 'Los correos electrónicos no coinciden.');
          valid = false;
        }
        if (telefono.length < 8) {
          showFieldError(telInput, 'Ingresá un número de teléfono válido (mínimo 8 dígitos).');
          valid = false;
        }

        if (!valid) {
          const firstErr = document.querySelector('.checkout-field-error');
          firstErr?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        saveState({
          cursoId: curso.id,
          cursoTitulo: curso.titulo,
          cursoInstitucion: curso.institucion,
          precioBase: basePrice,
          nombre,
          dni,
          cuil,
          email,
          telefono,
          cuota3
        });

        window.location.href = `checkout-paso-2.html?id=${encodeURIComponent(curso.id)}`;
      });
    });
  }

  // ========================================================================
  // PASO 2: Tarjeta (vacía, solo números, preview en vivo, cupón y cuotas)
  // ========================================================================
  function initPaso2(curso) {
    const saved = getState();
    const basePrice = curso.precio;
    let discountPercent = saved.cursoId === curso.id ? (saved.discountPercent || 0) : 0;
    let couponCode = saved.cursoId === curso.id ? (saved.couponCode || '') : '';

    // Hidratar tarjeta resumen lateral con el curso seleccionado
    setNodeImage('39:9449', curso.imagen, curso.titulo);
    setNodeText('39:9452', (curso.rubro || '').toUpperCase());
    setNodeText('39:9454', curso.titulo);
    setNodeText('39:9459', `${curso.institucion} (${curso.ciudad})`);
    setNodeText('39:9467', curso.cohorte || `Cohorte ${curso.ciudad}`);
    setNodeText('39:9474', `${curso.duracion} · ${curso.modalidad}`);
    setNodeText('39:9481', 'Certificado digital con QR');
    hydrateCancelModal(curso, basePrice > 0 ? `${formatARS(basePrice)} ARS` : 'Gratuito');

    const cuotasSelect = document.querySelector('select[data-node-id="39:9383"]');

    function updatePricingUI() {
      const discountAmount = Math.round((basePrice * discountPercent) / 100);
      const finalTotal = Math.max(0, basePrice - discountAmount);
      const cuota3 = Math.round(finalTotal / 3);
      const cuota6 = Math.round((finalTotal * 1.08) / 6);

      setNodeText('39:9304', finalTotal > 0 ? `${formatARS(finalTotal)} ARS total` : 'Gratuito');
      setNodeText('39:9487', basePrice > 0 ? `${formatARS(basePrice)} ARS` : 'Gratuito');
      setNodeText('39:9504', finalTotal > 0 ? formatARS(finalTotal) : 'Gratuito');
      setNodeText('39:9511', finalTotal > 0 ? `o 3 cuotas fijas de ${formatARS(cuota3)} ARS` : 'Sin cargo · 100% Becado');
      setNodeText('59:10809', finalTotal > 0 ? `${formatARS(finalTotal)} ARS` : 'Gratuito');

      if (cuotasSelect && finalTotal > 0) {
        const selectedIdx = cuotasSelect.selectedIndex >= 0 ? cuotasSelect.selectedIndex : 0;
        cuotasSelect.innerHTML = `
          <option value="3 cuotas fijas de ${formatARS(cuota3)} ARS">3 cuotas fijas de ${formatARS(cuota3)} ARS (Sin interés)</option>
          <option value="1 pago de ${formatARS(finalTotal)} ARS">1 pago de ${formatARS(finalTotal)} ARS (Contado)</option>
          <option value="6 cuotas fijas de ${formatARS(cuota6)} ARS">6 cuotas fijas de ${formatARS(cuota6)} ARS (Plan Cuota Simple)</option>
        `;
        cuotasSelect.selectedIndex = Math.min(selectedIdx, cuotasSelect.options.length - 1);
      }

      saveState({
        cursoId: curso.id,
        cursoTitulo: curso.titulo,
        precioBase: basePrice,
        discountPercent,
        couponCode,
        totalFinal: finalTotal
      });
    }

    // Vista previa de la tarjeta en vivo (sin datos falsos pre-rellenados)
    function updateCardPreview(numVal, holderVal, expVal) {
      const digits = (numVal || '').replace(/\D/g, '');
      let masked = '•••• •••• •••• ••••';
      if (digits.length > 0) {
        const padded = digits.padEnd(16, '•');
        masked = `${padded.slice(0, 4)} ${padded.slice(4, 8)} ${padded.slice(8, 12)} ${padded.slice(12, 16)}`;
      }
      setNodeText('39:9323', masked);
      setNodeText('39:9328', (holderVal || '').trim().toUpperCase() || 'NOMBRE DEL TITULAR');
      setNodeText('39:9332', (expVal || '').trim() || 'MM/AA');
    }

    const cardNumberInput = mountRealInput('39:9338', {
      id: 'checkout-card-number',
      type: 'text',
      inputMode: 'numeric',
      digitsOnly: true,
      maxDigits: 16,
      maxLength: 19,
      formatter: formatCardNumber,
      placeholder: '0000 0000 0000 0000',
      autocomplete: 'cc-number',
      initialValue: saved.cardNumber ? formatCardNumber(saved.cardNumber) : '',
      onChange: (val) => updateCardPreview(val, cardHolderInput?.value, cardExpiryInput?.value)
    });

    const cardHolderInput = mountRealInput('39:9351', {
      id: 'checkout-card-holder',
      type: 'text',
      uppercase: true,
      placeholder: 'COMO FIGURA EN LA TARJETA',
      autocomplete: 'cc-name',
      initialValue: saved.cardHolder || '',
      onChange: (val) => updateCardPreview(cardNumberInput?.value, val, cardExpiryInput?.value)
    });

    const cardExpiryInput = mountRealInput('39:9362', {
      id: 'checkout-card-expiry',
      type: 'text',
      inputMode: 'numeric',
      digitsOnly: true,
      maxDigits: 4,
      maxLength: 5,
      formatter: formatExpiry,
      placeholder: 'MM/AA',
      autocomplete: 'cc-exp',
      initialValue: saved.cardExpiry || '',
      onChange: (val) => updateCardPreview(cardNumberInput?.value, cardHolderInput?.value, val)
    });

    const cardCvvInput = mountRealInput('39:9375', {
      id: 'checkout-card-cvv',
      type: 'text',
      inputMode: 'numeric',
      digitsOnly: true,
      maxDigits: 4,
      maxLength: 4,
      letterSpacing: '2px',
      placeholder: '123',
      autocomplete: 'cc-csc',
      initialValue: ''
    });

    // Inicializar preview vacío o con lo que haya cargado el usuario
    updateCardPreview(cardNumberInput?.value, cardHolderInput?.value, cardExpiryInput?.value);
    updatePricingUI();

    // Cupón de descuento interactivo
    const couponInput = mountRealInput('39:9514', {
      id: 'checkout-coupon',
      type: 'text',
      uppercase: true,
      placeholder: 'Código (ej: TDF10)',
      initialValue: couponCode
    });

    const applyBtn = Array.from(document.querySelectorAll('div, button, a')).find(
      (el) => (el.textContent || '').trim() === 'Aplicar' && el.children.length <= 2
    );
    if (applyBtn && couponInput) {
      applyBtn.setAttribute('data-interactive', 'true');
      applyBtn.style.cursor = 'pointer';
      applyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const code = (couponInput.value || '').trim().toUpperCase();
        const couponRow = document.querySelector('[data-node-id="39:9512"]') || couponInput.closest('[data-name="Input"]')?.parentElement?.parentElement;
        let msg = couponRow?.parentElement?.querySelector('.coupon-feedback');
        if (!msg && couponRow) {
          msg = document.createElement('p');
          msg.className = 'coupon-feedback';
          msg.style.cssText = "width:100%;font-size:12px;font-weight:600;margin-top:6px;padding-left:6px;font-family:'Plus Jakarta Sans',sans-serif;";
          couponRow.insertAdjacentElement('afterend', msg);
        }
        if (COUPONS[code]) {
          discountPercent = COUPONS[code].percent;
          couponCode = code;
          if (msg) {
            msg.style.color = '#173b32';
            msg.textContent = `✓ Cupón aplicado: ${COUPONS[code].label}`;
          }
          updatePricingUI();
        } else {
          discountPercent = 0;
          couponCode = '';
          if (msg) {
            msg.style.color = '#ba1a1a';
            msg.textContent = 'Cupón no válido. Probá con TDF10, CAPACITAR15 o MIRGOR20.';
          }
          updatePricingUI();
        }
      });
    }

    // ======================================================================
    // Paneles dinámicos para los 3 métodos de pago (Tarjeta / MP / Transfer)
    // ======================================================================
    let selectedMethod = saved.paymentMethod || 'tarjeta';
    const cardFormContainer = document.querySelector('[data-node-id="39:9305"]');
    const cardGraphic = document.querySelector('[data-node-id="39:9306"]');
    const cardFieldsForm = document.querySelector('[data-node-id="39:9333"]');
    const paymentCards = document.querySelectorAll('.payment-method-card[data-payment-method]');

    let mpPanel = null;
    let transferPanel = null;
    let transferRefInput = null;

    if (cardFormContainer) {
      mpPanel = document.createElement('div');
      mpPanel.id = 'panel-mercadopago';
      mpPanel.className = 'alt-payment-panel';
      mpPanel.style.display = 'none';
      mpPanel.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between;">
          <div style="flex:1 1 260px;">
            <span style="display:inline-block;background:#d9e6dc;color:#173b32;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;text-transform:uppercase;margin-bottom:10px;">Acreditación inmediata · PC y Celular</span>
            <h3 style="font-size:18px;font-weight:800;color:#00251d;margin-bottom:6px;">Pagá con tu cuenta de Mercado Pago</h3>
            <p style="font-size:13.5px;color:#414845;line-height:1.5;margin-bottom:12px;">
              Seleccioná este método y continuá al paso de revisión. El pago con dinero en cuenta o QR se confirmará recién al finalizar en el <strong>Paso 3</strong>.
            </p>
            <div style="background:#ffffff;border:1px solid #d2e7dc;border-radius:14px;padding:12px 14px;font-size:13px;color:#141e1b;">
              <div><strong>Comercio:</strong> capacitados.ar (Tierra del Fuego)</div>
              <div><strong>Total a abonar:</strong> <span id="mp-total-amount" style="color:#173b32;font-weight:800;">${formatARS(getState().totalFinal ?? basePrice)} ARS</span></div>
              <div><strong>Comprobante para:</strong> ${saved.email || 'tu correo registrado'}</div>
            </div>
          </div>
          <div style="background:#ffffff;border:1px solid #d2e7dc;border-radius:18px;padding:16px;text-align:center;flex:0 0 auto;margin:0 auto;">
            <svg width="128" height="128" viewBox="0 0 120 120" fill="none" aria-label="Código QR de Mercado Pago">
              <rect width="120" height="120" rx="10" fill="#ffffff"/>
              <rect x="10" y="10" width="32" height="32" rx="4" stroke="#173b32" stroke-width="6"/>
              <rect x="20" y="20" width="12" height="12" fill="#173b32"/>
              <rect x="78" y="10" width="32" height="32" rx="4" stroke="#173b32" stroke-width="6"/>
              <rect x="88" y="20" width="12" height="12" fill="#173b32"/>
              <rect x="10" y="78" width="32" height="32" rx="4" stroke="#173b32" stroke-width="6"/>
              <rect x="20" y="88" width="12" height="12" fill="#173b32"/>
              <rect x="52" y="14" width="8" height="8" fill="#173b32"/><rect x="64" y="26" width="8" height="8" fill="#173b32"/>
              <rect x="52" y="42" width="16" height="16" rx="3" fill="#009ee3"/>
              <rect x="14" y="54" width="10" height="8" fill="#173b32"/><rect x="30" y="54" width="12" height="8" fill="#173b32"/>
              <rect x="76" y="52" width="12" height="8" fill="#173b32"/><rect x="96" y="52" width="12" height="12" fill="#173b32"/>
              <rect x="54" y="72" width="10" height="10" fill="#173b32"/><rect x="72" y="72" width="14" height="8" fill="#173b32"/>
              <rect x="94" y="76" width="14" height="10" fill="#173b32"/><rect x="54" y="92" width="18" height="12" fill="#173b32"/>
              <rect x="80" y="94" width="10" height="14" fill="#173b32"/><rect x="98" y="94" width="10" height="10" fill="#173b32"/>
            </svg>
            <div style="font-size:11px;font-weight:700;color:#42655b;margin-top:6px;">QR / App Mercado Pago</div>
          </div>
        </div>`;

      transferPanel = document.createElement('div');
      transferPanel.id = 'panel-transferencia';
      transferPanel.className = 'alt-payment-panel';
      transferPanel.style.display = 'none';
      transferPanel.innerHTML = `
        <span style="display:inline-block;background:#ffdcbd;color:#2c1600;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;text-transform:uppercase;margin-bottom:10px;">Transferencia bancaria CBU / Alias</span>
        <h3 style="font-size:18px;font-weight:800;color:#00251d;margin-bottom:6px;">Transferí en 3 pasos simples</h3>
        <p style="font-size:13px;color:#414845;line-height:1.5;margin-bottom:14px;">
          <strong>1.</strong> Copiá el Alias o CBU · <strong>2.</strong> Transferí desde tu banco o billetera · <strong>3.</strong> Ingresá el N° de operación abajo y tocá <strong>Continuar a Revisión</strong>.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;background:#ffffff;border:1px solid #d2e7dc;border-radius:16px;padding:14px 16px;margin-bottom:16px;font-size:13.5px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span><strong>Alias:</strong> CAPACITADOS.TDF</span>
            <button type="button" class="copy-pill-btn" data-copy="CAPACITADOS.TDF">Copiar Alias</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span><strong>CBU:</strong> 0110599540059912345678</span>
            <button type="button" class="copy-pill-btn" data-copy="0110599540059912345678">Copiar CBU</button>
          </div>
          <div><strong>Titular:</strong> Capacitados.ar Formación TDF · <strong>CUIT:</strong> 30-71684210-9</div>
          <div><strong>Monto exacto a transferir:</strong> <span id="transfer-total-amount" style="color:#173b32;font-weight:800;">${formatARS(getState().totalFinal ?? basePrice)} ARS</span></div>
        </div>
        <div>
          <label for="checkout-transfer-ref" style="display:block;font-size:13px;font-weight:700;color:#141e1b;margin-bottom:6px;">Número de operación / comprobante (solo números)</label>
          <div data-name="Input" style="background:#ffffff;border:1px solid rgba(23,59,50,0.2);border-radius:48px;padding:12px 18px;">
            <input id="checkout-transfer-ref" type="text" inputmode="numeric" maxlength="16" placeholder="Ej: 48291034" value="${saved.transferRef || ''}" style="width:100%;border:none;outline:none;background:transparent;font-family:'Plus Jakarta Sans',sans-serif;font-size:15px;color:#141e1b;" />
          </div>
        </div>`;

      cardFormContainer.insertBefore(mpPanel, cardGraphic);
      cardFormContainer.insertBefore(transferPanel, cardGraphic);

      transferRefInput = document.getElementById('checkout-transfer-ref');
      if (transferRefInput) {
        transferRefInput.addEventListener('keydown', (e) => {
          const allowed = ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'];
          if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
          if (!/^[0-9]$/.test(e.key)) e.preventDefault();
        });
        transferRefInput.addEventListener('input', () => {
          transferRefInput.value = transferRefInput.value.replace(/\D/g, '').slice(0, 16);
          clearFieldError(transferRefInput.closest('[data-name="Input"]'));
        });
      }

      transferPanel.querySelectorAll('[data-copy]').forEach((copyBtn) => {
        copyBtn.addEventListener('click', () => {
          const val = copyBtn.getAttribute('data-copy');
          navigator.clipboard?.writeText(val).catch(() => {});
          const prev = copyBtn.textContent;
          copyBtn.textContent = '✓ ¡Copiado!';
          setTimeout(() => { copyBtn.textContent = prev; }, 1600);
        });
      });
    }

    function switchPaymentMethod(method) {
      selectedMethod = method;
      paymentCards.forEach((card) => {
        card.classList.toggle('is-selected', card.getAttribute('data-payment-method') === method);
      });

      const isCard = method === 'tarjeta';
      if (cardGraphic) {
        if (isCard) cardGraphic.style.removeProperty('display');
        else cardGraphic.style.setProperty('display', 'none', 'important');
      }
      if (cardFieldsForm) {
        // Ocultar solo los campos de tarjeta (con !important para ganar a media queries mobile), manteniendo visible "Continuar a Revisión"
        const children = Array.from(cardFieldsForm.children);
        children.forEach((child, idx) => {
          const isActionsFooter = idx === children.length - 1 || (child.textContent || '').includes('Continuar a Revisión');
          if (!isActionsFooter) {
            if (isCard) child.style.removeProperty('display');
            else child.style.setProperty('display', 'none', 'important');
          }
        });
      }
      if (mpPanel) mpPanel.style.display = method === 'mercadopago' ? 'block' : 'none';
      if (transferPanel) transferPanel.style.display = method === 'transferencia' ? 'block' : 'none';

      const currentTotal = getState().totalFinal ?? basePrice;
      const mpAmt = document.getElementById('mp-total-amount');
      const trAmt = document.getElementById('transfer-total-amount');
      if (mpAmt) mpAmt.textContent = currentTotal > 0 ? `${formatARS(currentTotal)} ARS` : 'Gratuito';
      if (trAmt) trAmt.textContent = currentTotal > 0 ? `${formatARS(currentTotal)} ARS` : 'Gratuito';
    }

    paymentCards.forEach((card) => {
      card.addEventListener('click', () => {
        switchPaymentMethod(card.getAttribute('data-payment-method'));
      });
    });

    switchPaymentMethod(selectedMethod);

    // Validar y guardar al presionar "Continuar a Revisión"
    const continueBtns = Array.from(document.querySelectorAll('a, button, [data-name*="Button"]')).filter((el) =>
      (el.textContent || '').includes('Continuar a Revisión')
    );

    continueBtns.forEach((btn) => {
      btn.setAttribute('data-wired', 'true');
      btn.setAttribute('data-interactive', 'true');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const currentTotal = getState().totalFinal ?? basePrice;

        if (selectedMethod === 'tarjeta') {
          let valid = true;
          const digits = (cardNumberInput?.value || '').replace(/\D/g, '');
          const holder = (cardHolderInput?.value || '').trim().toUpperCase();
          const expiry = (cardExpiryInput?.value || '').trim();
          const cvv = (cardCvvInput?.value || '').replace(/\D/g, '');

          if (digits.length !== 16) {
            showFieldError(cardNumberInput, 'Ingresá los 16 dígitos de tu tarjeta.');
            valid = false;
          }
          if (holder.length < 3) {
            showFieldError(cardHolderInput, 'Ingresá el nombre del titular como figura en la tarjeta.');
            valid = false;
          }
          const expMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
          if (!expMatch || Number(expMatch[1]) < 1 || Number(expMatch[1]) > 12) {
            showFieldError(cardExpiryInput, 'Ingresá un vencimiento válido entre 01 y 12 (MM/AA).');
            valid = false;
          } else {
            const expMonth = Number(expMatch[1]);
            const expYear = 2000 + Number(expMatch[2]);
            const now = new Date();
            if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
              showFieldError(cardExpiryInput, 'La tarjeta ingresada está vencida.');
              valid = false;
            }
          }
          if (cvv.length < 3 || cvv.length > 4) {
            showFieldError(cardCvvInput, 'Ingresá un código de seguridad de 3 o 4 dígitos.');
            valid = false;
          }

          if (!valid) {
            document.querySelector('.checkout-field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }

          const planCuotas = cuotasSelect?.value || `3 cuotas fijas de ${formatARS(Math.round(currentTotal / 3))} ARS`;
          const cuotasIdx = cuotasSelect ? cuotasSelect.selectedIndex : 0;
          const cuotasCount = cuotasIdx === 1 ? 1 : cuotasIdx === 2 ? 6 : 3;
          const cuotaAmount = cuotasCount === 1
            ? currentTotal
            : cuotasCount === 6
              ? Math.round((currentTotal * 1.08) / 6)
              : Math.round(currentTotal / 3);

          saveState({
            paymentMethod: 'tarjeta',
            cardNumber: digits,
            cardLast4: digits.slice(-4),
            cardBrand: detectCardBrand(digits),
            cardHolder: holder,
            cardExpiry: expiry,
            planCuotas,
            cuotasCount,
            cuotaAmount
          });
        } else if (selectedMethod === 'mercadopago') {
          saveState({
            paymentMethod: 'mercadopago',
            cardBrand: 'Mercado Pago',
            cardLast4: '',
            cardHolder: (getState().nombre || 'Cuenta Mercado Pago').toUpperCase(),
            planCuotas: currentTotal > 0 ? `Mercado Pago · 1 pago de ${formatARS(currentTotal)} ARS` : 'Gratuito (Becado)'
          });
        } else if (selectedMethod === 'transferencia') {
          const ref = (transferRefInput?.value || '').replace(/\D/g, '');
          if (ref.length < 6) {
            showFieldError(transferRefInput, 'Ingresá el número de operación/comprobante (mínimo 6 dígitos).');
            transferRefInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
          saveState({
            paymentMethod: 'transferencia',
            transferRef: ref,
            cardBrand: 'Transferencia Bancaria',
            cardLast4: '',
            cardHolder: `COMPROBANTE N° ${ref}`,
            planCuotas: currentTotal > 0 ? `Transferencia Bancaria · ${formatARS(currentTotal)} ARS` : 'Gratuito (Becado)'
          });
        }

        window.location.href = `checkout-paso-3.html?id=${encodeURIComponent(curso.id)}`;
      });
    });
  }

  // ========================================================================
  // PASO 3: Revisión Final — Mostrar todos los datos ingresados por el usuario
  // ========================================================================
  function initPaso3(curso) {
    const saved = getState();
    const total = saved.cursoId === curso.id && saved.totalFinal !== undefined ? saved.totalFinal : curso.precio;
    const cuotasCount = saved.cuotasCount || 3;
    const cuotaAmount = saved.cuotaAmount || Math.round(total / 3);

    // Hidratar tarjeta lateral con el curso seleccionado
    setNodeImage('39:9733', curso.imagen, curso.titulo);
    setNodeText('39:9737', curso.badgeModalidad || curso.modalidad);
    setNodeText('39:9740', curso.rubro);
    setNodeText('39:9742', curso.titulo);
    setNodeText('39:9749', curso.institucion);
    const paso3InitEl = document.getElementById('paso3-academia-initials');
    if (paso3InitEl) {
      const words = String(curso.institucion || 'CA').replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñ0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
      paso3InitEl.textContent = (words.length >= 2 ? words[0][0] + words[1][0] : String(curso.institucion || 'CA').slice(0, 2)).toUpperCase();
    }
    setNodeText('39:9751', curso.sede);
    setNodeText('39:9759', curso.cohorte || `Cohorte ${curso.ciudad}`);
    setNodeText('39:9764', curso.duracion);
    setNodeText('39:9769', 'Certificado digital con QR');
    hydrateCancelModal(curso, total > 0 ? `${formatARS(total)} ARS` : 'Gratuito');

    if (saved.nombre) setNodeText('39:9625', saved.nombre);
    if (saved.dni) setNodeText('39:9629', `DNI ${Number(saved.dni).toLocaleString('es-AR')}`);
    const cuilPill = document.querySelector('[data-node-id="39:9632"]');
    if (saved.cuil) {
      setNodeText('39:9633', `CUIL / CUIT: ${saved.cuil}`);
      if (cuilPill) cuilPill.style.display = 'inline-flex';
    } else if (cuilPill) {
      cuilPill.style.display = 'none';
    }
    if (saved.email) setNodeText('39:9641', saved.email);
    if (saved.telefono) setNodeText('39:9647', saved.telefono);

    if (saved.paymentMethod === 'mercadopago') {
      setNodeText('39:9670', 'Mercado Pago · Dinero en cuenta o QR');
      setNodeText('39:9672', 'ACREDITACIÓN INMEDIATA AL CONFIRMAR');
      setNodeText('39:9675', 'MEDIO ELEGIDO EN PASO 2');
      setNodeText('39:9677', total > 0 ? '1 pago con Mercado Pago de' : 'Gratuito');
      setNodeText('39:9679', total > 0 ? `${formatARS(total)} ARS ` : 'Gratuito ');
      setNodeText('39:9680', total > 0 ? 'total' : '');
      setNodeText('39:9727', total > 0 ? `Confirmar Inscripción y Pagar ${formatARS(total)} ARS` : 'Confirmar Inscripción Gratuita');
    } else if (saved.paymentMethod === 'transferencia') {
      setNodeText('39:9670', 'Transferencia Bancaria (Alias CAPACITADOS.TDF)');
      setNodeText('39:9672', `COMPROBANTE N° ${saved.transferRef || 'REGISTRADO'}`);
      setNodeText('39:9675', 'TRANSFERENCIA REGISTRADA');
      setNodeText('39:9677', 'Pago único por transferencia');
      setNodeText('39:9679', total > 0 ? `${formatARS(total)} ARS ` : 'Gratuito ');
      setNodeText('39:9680', 'total');
      setNodeText('39:9727', 'Confirmar Inscripción y Validar Transferencia');
    } else {
      if (saved.cardLast4) {
        setNodeText('39:9670', `${saved.cardBrand || 'Tarjeta de Crédito'} terminada en •••• ${saved.cardLast4}`);
        if (saved.cardHolder) setNodeText('39:9672', saved.cardHolder);
      }
      setNodeText('39:9675', 'FINANCIACIÓN ELEGIDA EN PASO 2');
      if (total === 0) {
        setNodeText('39:9677', 'Gratuito');
        setNodeText('39:9679', 'Gratuito ');
        setNodeText('39:9680', '');
      } else if (cuotasCount === 1) {
        setNodeText('39:9677', '1 pago contado de');
        setNodeText('39:9679', `${formatARS(total)} ARS `);
        setNodeText('39:9680', 'sin interés');
      } else {
        setNodeText('39:9677', `${cuotasCount} cuotas fijas de`);
        setNodeText('39:9679', `${formatARS(cuotaAmount)} ARS `);
        setNodeText('39:9680', '/ mes');
      }
      setNodeText('39:9727', total > 0 ? `Confirmar Inscripción y Pagar ${formatARS(total)} ARS` : 'Confirmar Inscripción Gratuita');
    }

    setNodeText('39:9780', total > 0 ? `${formatARS(total)} ARS` : 'Gratuito');
    setNodeText('39:9800', total > 0 ? `${formatARS(total)} ` : 'Gratuito');
    setNodeText('59:10809', total > 0 ? `${formatARS(total)} ARS` : 'Gratuito');

    // Interceptar botón final para mostrar cartel de confirmación de operación
    const confirmBtn = document.querySelector('[data-node-id="39:9724"]');
    if (confirmBtn) {
      confirmBtn.removeAttribute('href');
      confirmBtn.setAttribute('data-wired', 'true');
      confirmBtn.setAttribute('data-interactive', 'true');
      confirmBtn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          let payLabel = 'Tarjeta';
          if (saved.paymentMethod === 'mercadopago') payLabel = 'Mercado Pago';
          else if (saved.paymentMethod === 'transferencia') payLabel = 'Transferencia Bancaria';
          showOperationConfirmedModal({
            curso,
            email: saved.email || 'tu correo registrado',
            total,
            paymentLabel: payLabel,
            nextUrl: `confirmacion.html?id=${encodeURIComponent(curso.id)}`
          });
        },
        true
      );
    }
  }

  function showOperationConfirmedModal({ curso, email, total, paymentLabel, nextUrl }) {
    const existing = document.getElementById('op-confirmed-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'op-confirmed-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'op-confirmed-title');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:100001;background:rgba(0,37,29,0.62);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';

    const montoTexto =
      total > 0 ? `${formatARS(total)} ARS · ${paymentLabel || 'Pago confirmado'}` : 'Gratuito · Beca 100%';

    overlay.innerHTML = `
      <div style="background:#ffffff;border-radius:28px;max-width:460px;width:100%;padding:28px 24px;box-shadow:0 24px 60px rgba(0,37,29,0.28);text-align:center;font-family:'Plus Jakarta Sans',sans-serif;color:#141e1b;">
        <div style="width:64px;height:64px;border-radius:9999px;background:#d9e6dc;color:#173b32;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 14px;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        </div>
        <div style="display:inline-block;background:#ebf6f1;color:#173b32;font-size:11px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;padding:4px 12px;border-radius:9999px;margin-bottom:10px;">
          Operación Confirmada
        </div>
        <h2 id="op-confirmed-title" style="font-family:'Bricolage Grotesque',sans-serif;font-size:24px;font-weight:700;color:#00251d;line-height:1.2;margin:0 0 10px 0;">
          ¡Inscripción completada con éxito!
        </h2>
        <p style="font-size:14px;color:#414845;line-height:1.5;margin:0 0 16px 0;">
          Tu vacante quedó reservada. A tu correo <strong>${email}</strong> llegará toda la información para proseguir con la cursada, horarios y accesos.
        </p>
        <div style="background:#f1fcf7;border:1px solid #d9e6dc;border-radius:16px;padding:12px 14px;text-align:left;font-size:13px;margin-bottom:20px;display:flex;flex-direction:column;gap:6px;">
          <div><span style="color:#556159;">Curso:</span> <strong style="color:#00251d;">${curso.titulo}</strong></div>
          <div><span style="color:#556159;">Operación:</span> <strong style="color:#173b32;">${montoTexto}</strong></div>
        </div>
        <button type="button" id="op-confirmed-go" style="width:100%;background:#00251d;color:#ffffff;border:none;border-radius:9999px;padding:14px 20px;font-family:'Plus Jakarta Sans',sans-serif;font-size:15px;font-weight:700;cursor:pointer;">
          Ver constancia de inscripción →
        </button>
      </div>
    `;

    document.body.appendChild(overlay);
    const goBtn = overlay.querySelector('#op-confirmed-go');
    if (goBtn) {
      goBtn.focus();
      goBtn.addEventListener('click', () => {
        window.location.href = nextUrl;
      });
    }
  }

  function printOfficialDocument(type, curso, saved, total) {
    const now = new Date();
    const fecha = now.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const hora = now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    const nroOp = 'CAP-' + String(now.getTime()).slice(-8);
    const nombre = saved.nombre || 'Alumno/a Inscripto/a';
    const dni = saved.dni ? Number(saved.dni).toLocaleString('es-AR') : 'No informado';
    const cuil = saved.cuil || 'No informado';
    const email = saved.email || 'No informado';
    const telefono = saved.telefono || 'No informado';
    const cursoTitulo = saved.cursoTitulo || curso.titulo;
    const institucion = saved.cursoInstitucion || curso.institucion || 'capacitados.ar';
    let medioPago = 'Pago online verificado';
    if (saved.paymentMethod === 'mercadopago') {
      medioPago = 'Mercado Pago (Dinero en cuenta / QR)';
    } else if (saved.paymentMethod === 'transferencia') {
      medioPago = `Transferencia Bancaria · Ref. N° ${saved.transferRef || nroOp}`;
    } else if (saved.cardLast4) {
      medioPago = `${saved.cardBrand || 'Tarjeta de Crédito'} terminada en •••• ${saved.cardLast4}`;
    }
    const planCuotas = saved.planCuotas || (total > 0 ? `1 pago de ${formatARS(total)} ARS` : 'Beca 100% (Gratuito)');
    const totalTexto = total > 0 ? `${formatARS(total)} ARS` : 'Gratuito (Becado)';
    const cuponLine = saved.couponCode
      ? `<tr><td class="k">Cupón aplicado</td><td class="v">${saved.couponCode} (${saved.discountPercent}% OFF)</td></tr>`
      : '';

    const isFullReceipt = type === 'comprobante';
    const docTitle = isFullReceipt
      ? 'Comprobante de Pago y Constancia de Matriculación'
      : 'Constancia Oficial de Matriculación';

    const paymentSection = isFullReceipt
      ? `
        <div class="section">
          <h3>Detalle de Facturación y Pago</h3>
          <table>
            <tr><td class="k">Comprobante N°</td><td class="v">${nroOp} · Factura C</td></tr>
            <tr><td class="k">Medio de pago</td><td class="v">${medioPago}</td></tr>
            <tr><td class="k">Titular de tarjeta</td><td class="v">${saved.cardHolder || nombre.toUpperCase()}</td></tr>
            <tr><td class="k">Plan elegido</td><td class="v">${planCuotas}</td></tr>
            ${cuponLine}
            <tr class="total-row"><td class="k">TOTAL ABONADO</td><td class="v">${totalTexto}</td></tr>
          </table>
        </div>`
      : '';

    const htmlDoc = `<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="UTF-8">
  <title>${docTitle} — ${nroOp}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #141e1b; background: #ffffff; padding: 32px; }
    .sheet { max-width: 720px; margin: 0 auto; border: 2px solid #173b32; border-radius: 18px; overflow: hidden; }
    .head { background: #173b32; color: #f1fcf7; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
    .brand span { color: #ffb86e; }
    .badge { background: rgba(255,184,110,0.2); border: 1px solid #ffb86e; color: #ffdcbd; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .body { padding: 26px 28px; }
    h1 { font-size: 20px; color: #00251d; margin-bottom: 6px; }
    .sub { font-size: 13px; color: #556159; margin-bottom: 20px; }
    .section { margin-bottom: 18px; background: #f4fbf8; border: 1px solid #d9e6dc; border-radius: 12px; padding: 14px 16px; }
    .section h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.6px; color: #42655b; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    td { padding: 6px 4px; border-bottom: 1px solid rgba(23,59,50,0.08); }
    tr:last-child td { border-bottom: none; }
    td.k { color: #556159; width: 42%; font-weight: 600; }
    td.v { color: #00251d; font-weight: 700; text-align: right; }
    .total-row td { font-size: 16px; color: #173b32; padding-top: 10px; border-top: 2px solid #173b32; }
    .foot { padding: 16px 28px; background: #ebf6f1; font-size: 11.5px; color: #414845; display: flex; justify-content: space-between; align-items: center; }
    @media print { body { padding: 0; } .sheet { border-width: 1px; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">capacitados<span>.ar</span></div>
        <div style="font-size:11px;opacity:0.85;margin-top:2px;">Plataforma Fueguina de Formación Técnica y Oficios</div>
      </div>
      <div class="badge">Vacante Confirmada</div>
    </div>
    <div class="body">
      <h1>${docTitle}</h1>
      <p class="sub">Emitido el ${fecha} a las ${hora} hs · Código de verificación: <strong>${nroOp}</strong></p>

      <div class="section">
        <h3>Datos del Estudiante</h3>
        <table>
          <tr><td class="k">Nombre y Apellido</td><td class="v">${nombre}</td></tr>
          <tr><td class="k">DNI</td><td class="v">${dni}</td></tr>
          <tr><td class="k">CUIL / CUIT</td><td class="v">${cuil}</td></tr>
          <tr><td class="k">Correo Electrónico</td><td class="v">${email}</td></tr>
          <tr><td class="k">Teléfono / WhatsApp</td><td class="v">${telefono}</td></tr>
        </table>
      </div>

      <div class="section">
        <h3>Datos de la Capacitación</h3>
        <table>
          <tr><td class="k">Curso / Taller</td><td class="v">${cursoTitulo}</td></tr>
          <tr><td class="k">Institución Dictante</td><td class="v">${institucion}</td></tr>
          <tr><td class="k">Modalidad y Sede</td><td class="v">${curso.modalidad || 'Presencial'} · ${curso.sede || 'Tierra del Fuego'}</td></tr>
          <tr><td class="k">Horarios</td><td class="v">${curso.horario || 'Según cohorte vigente'}</td></tr>
          <tr><td class="k">Estado de Matrícula</td><td class="v" style="color:#173b32;">CONFIRMADA Y ACTIVA</td></tr>
        </table>
      </div>

      ${paymentSection}
    </div>
    <div class="foot">
      <span>capacitados.ar · Tierra del Fuego, Argentina</span>
      <span>Comprobante de inscripción válido para presentar en sede</span>
    </div>
  </div>
</body>
</html>`;

    // Usar iframe oculto para disparar impresión/Guardar como PDF sin bloqueo de popups
    let iframe = document.getElementById('capacitados-print-frame');
    if (iframe) iframe.remove();
    iframe = document.createElement('iframe');
    iframe.id = 'capacitados-print-frame';
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow.document;
    frameDoc.open();
    frameDoc.write(htmlDoc);
    frameDoc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 250);
  }

  // ========================================================================
  // CONFIRMACIÓN: Mostrar comprobante con el nombre, mail, curso y pago real
  // ========================================================================
  function initConfirmacion(curso) {
    const saved = getState();
    const total = saved.cursoId === curso.id && saved.totalFinal !== undefined ? saved.totalFinal : curso.precio;
    const firstName = (saved.nombre || '').trim().split(/\s+/)[0];

    if (firstName) {
      setNodeText('39:9902', `¡Felicitaciones, ${firstName}! Tu vacante está confirmada.`);
    }
    if (saved.email) {
      const emailP = document.querySelector('[data-node-id="39:9904"] p');
      if (emailP) {
        emailP.innerHTML = `A tu correo <span class="font-bold text-[#141e1b]">${saved.email}</span> llegará toda la información para proseguir con la cursada: horarios, accesos, comprobante y próximos pasos.`;
      }
    }
    setNodeText('39:9971', curso.badgeModalidad || curso.modalidad);
    setNodeText('39:9973', curso.duracion);
    setNodeText('39:9975', curso.cohorte || `Cohorte ${curso.ciudad}`);
    setNodeText('39:9978', curso.titulo);
    setNodeText('39:9980', curso.descripcion);
    setNodeText('39:9988', curso.institucion);
    const confInitEl = document.getElementById('conf-academia-initials');
    if (confInitEl) {
      const words = String(curso.institucion || 'CA').replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñ0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
      confInitEl.textContent = (words.length >= 2 ? words[0][0] + words[1][0] : String(curso.institucion || 'CA').slice(0, 2)).toUpperCase();
    }
    setNodeText('39:9990', `${curso.rubro} · ${curso.ciudad}, Tierra del Fuego`);
    setNodeText('39:9998', `Sede ${curso.modalidad}`);
    setNodeText('39:10000', `${curso.sede} (${curso.ciudad}, Tierra del Fuego)`);
    setNodeText('39:10014', curso.horario || curso.horarioCorto || curso.duracion);
    if (saved.nombre) setNodeText('39:10071', saved.nombre);
    setNodeText(
      '39:10066',
      saved.cuil || (saved.dni ? `DNI ${Number(saved.dni).toLocaleString('es-AR')}` : '—')
    );
    if (saved.planCuotas) setNodeText('39:10076', saved.planCuotas);
    let medioPagoLabel = 'Tarjeta de Crédito / Débito';
    if (saved.paymentMethod === 'mercadopago') {
      medioPagoLabel = 'Mercado Pago (Dinero en cuenta / QR)';
    } else if (saved.paymentMethod === 'transferencia') {
      medioPagoLabel = saved.transferRef
        ? `Transferencia Bancaria (Ref. ${saved.transferRef})`
        : 'Transferencia Bancaria';
    } else if (saved.cardLast4) {
      medioPagoLabel = `${saved.cardBrand || 'Tarjeta'} (•••• ${saved.cardLast4})`;
    }
    setNodeText('39:10081', medioPagoLabel);
    setNodeText('39:10085', total > 0 ? formatARS(total) : 'Gratuito');

    // Conectar botón "Descargar Constancia Oficial"
    const constanciaBtn = document.querySelector('[data-node-id="39:9965"]')?.closest('[data-name*="Button"], [data-name*="Link"], div.rounded-\\[9999px\\]') || document.querySelector('[data-node-id="39:9964"]')?.parentElement;
    if (constanciaBtn) {
      constanciaBtn.setAttribute('data-wired', 'true');
      constanciaBtn.setAttribute('data-interactive', 'true');
      constanciaBtn.style.cursor = 'pointer';
      constanciaBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        printOfficialDocument('constancia', curso, saved, total);
      });
    }

    // Conectar botón "Descargar Comprobante y Constancia"
    const comprobanteBtn = document.querySelector('[data-node-id="39:10130"]');
    if (comprobanteBtn) {
      comprobanteBtn.setAttribute('data-wired', 'true');
      comprobanteBtn.setAttribute('data-interactive', 'true');
      comprobanteBtn.style.cursor = 'pointer';
      comprobanteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        printOfficialDocument('comprobante', curso, saved, total);
      });
    }
  }

  // ========================================================================
  // FLUJO GRATUITO (2 PASOS): Datos del Alumno -> Confirmación Directa
  // ========================================================================
  function initInscripcionGratuita(curso) {
    const saved = getState();
    const detailHref = `detalle-curso.html?id=${encodeURIComponent(curso.id)}`;
    const backLink = document.getElementById('free-back-to-course');
    const cancelLink = document.getElementById('free-cancel-link');
    if (backLink) backLink.setAttribute('href', detailHref);
    if (cancelLink) cancelLink.setAttribute('href', detailHref);

    const imgEl = document.getElementById('free-course-img');
    if (imgEl && curso.imagen) {
      imgEl.src = `../${curso.imagen}`;
      imgEl.alt = curso.titulo;
    }
    const setIdText = (id, txt) => {
      const el = document.getElementById(id);
      if (el && txt !== undefined && txt !== null) el.textContent = txt;
    };
    const disponibles = Math.max(0, (curso.cupoMax || 20) - (curso.inscriptos || 0));
    const pct = Math.min(100, Math.max(8, Math.round(((curso.inscriptos || 10) / (curso.cupoMax || 20)) * 100)));

    setIdText('free-course-modalidad', curso.badgeModalidad || curso.modalidad);
    setIdText('free-course-rubro', curso.rubro);
    setIdText('free-course-titulo', curso.titulo);
    setIdText('free-course-academia', `Academia: ${curso.institucion}`);
    setIdText('free-course-duracion', curso.duracion);
    setIdText('free-course-horario', curso.horario || curso.horarioCorto || 'Según cohorte');
    setIdText('free-course-sede', `${curso.sede} (${curso.ciudad})`);
    setIdText('free-course-cupos', disponibles > 0 ? `${disponibles} cupos disponibles` : 'Cupo completo');
    setIdText('free-course-inscriptos', `${curso.inscriptos || 0}/${curso.cupoMax || 20} inscriptos`);
    const barEl = document.getElementById('free-course-bar');
    if (barEl) {
      barEl.style.width = `${pct}%`;
      barEl.style.background = curso.cuposUrgente ? '#d29049' : '#42655b';
    }
    const cuposEl = document.getElementById('free-course-cupos');
    if (cuposEl && curso.cuposUrgente) cuposEl.style.color = '#d29049';

    const nombreEl = document.getElementById('free-nombre');
    const dniEl = document.getElementById('free-dni');
    const telEl = document.getElementById('free-telefono');
    const emailEl = document.getElementById('free-email');
    const termsEl = document.getElementById('free-terms');
    const errEl = document.getElementById('free-form-error');
    const formEl = document.getElementById('free-enroll-form');

    if (nombreEl && saved.nombre) nombreEl.value = saved.nombre;
    if (dniEl && saved.dni) dniEl.value = saved.dni;
    if (telEl && saved.telefono) telEl.value = saved.telefono;
    if (emailEl && saved.email) emailEl.value = saved.email;

    [dniEl, telEl].forEach((numInput) => {
      if (!numInput) return;
      numInput.addEventListener('input', () => {
        numInput.value = numInput.value.replace(/\D/g, '');
      });
    });

    if (formEl) {
      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const nombre = (nombreEl?.value || '').trim();
        const dni = (dniEl?.value || '').replace(/\D/g, '');
        const telefono = (telEl?.value || '').replace(/\D/g, '');
        const email = (emailEl?.value || '').trim();

        let msg = '';
        if (nombre.length < 3 || !nombre.includes(' ')) msg = 'Ingresá tu nombre y apellido completo.';
        else if (dni.length < 7 || dni.length > 8) msg = 'Ingresá un DNI válido de 7 u 8 dígitos.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) msg = 'Ingresá un correo electrónico válido.';
        else if (!termsEl?.checked) msg = 'Debés aceptar los términos de inscripción para continuar.';

        if (msg) {
          if (errEl) {
            errEl.textContent = msg;
            errEl.style.display = 'block';
          }
          return;
        }
        if (errEl) errEl.style.display = 'none';

        saveState({
          cursoId: curso.id,
          cursoTitulo: curso.titulo,
          cursoInstitucion: curso.institucion,
          nombre,
          dni,
          telefono,
          email,
          paymentMethod: 'gratuito',
          planCuotas: 'Gratuito (100% becado)',
          precioBase: 0,
          discountPercent: 0,
          couponCode: '',
          totalFinal: 0
        });

        showOperationConfirmedModal({
          curso,
          email,
          total: 0,
          paymentLabel: 'Gratuito',
          nextUrl: `confirmacion-gratuita.html?id=${encodeURIComponent(curso.id)}`
        });
      });
    }
  }

  function initConfirmacionGratuita(curso) {
    const saved = getState();
    const firstName = (saved.nombre || '').trim().split(/\s+/)[0];
    const setIdText = (id, txt) => {
      const el = document.getElementById(id);
      if (el && txt !== undefined && txt !== null) el.textContent = txt;
    };

    if (firstName) {
      setIdText('free-conf-headline', `¡Felicitaciones, ${firstName}! Tu vacante está confirmada.`);
    }
    const emailMsg = document.getElementById('free-conf-email-msg');
    if (emailMsg && saved.email) {
      emailMsg.innerHTML = `A tu correo <strong>${saved.email}</strong> llegará toda la información para proseguir con la cursada: horarios, accesos, constancia y próximos pasos. No necesitás realizar ningún pago.`;
    }

    setIdText('free-conf-modalidad', curso.badgeModalidad || curso.modalidad);
    setIdText('free-conf-duracion', curso.duracion);
    setIdText('free-conf-titulo', curso.titulo);
    setIdText('free-conf-desc', curso.descripcion);
    setIdText('free-conf-academia', curso.institucion);
    setIdText('free-conf-alumno', saved.nombre ? `${saved.nombre}${saved.dni ? ` (DNI ${saved.dni})` : ''}` : 'Alumno registrado');
    setIdText('free-conf-sede', `${curso.sede} (${curso.ciudad}, Tierra del Fuego)`);
    setIdText('free-conf-horario', curso.horario || curso.horarioCorto || curso.duracion);

    const downloadBtn = document.getElementById('free-download-constancia');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', (e) => {
        e.preventDefault();
        printOfficialDocument('constancia', curso, saved, 0);
      });
    }
  }

  async function initCheckout() {
    const page = document.body.getAttribute('data-page') || '';
    const supported = [
      'checkout-paso-1.html',
      'checkout-paso-2.html',
      'checkout-paso-3.html',
      'confirmacion.html',
      'cancelacion.html',
      'inscripcion-gratuita.html',
      'confirmacion-gratuita.html'
    ];
    if (!supported.includes(page)) {
      return;
    }
    const curso = await resolveSelectedCourse();
    if (page === 'checkout-paso-1.html') {
      renderUnifiedWizard(1, curso.id);
      initPaso1(curso);
    } else if (page === 'checkout-paso-2.html') {
      renderUnifiedWizard(2, curso.id);
      initPaso2(curso);
    } else if (page === 'checkout-paso-3.html') {
      renderUnifiedWizard(3, curso.id);
      initPaso3(curso);
    } else if (page === 'confirmacion.html') {
      initConfirmacion(curso);
    } else if (page === 'cancelacion.html') {
      initPaso2(curso);
    } else if (page === 'inscripcion-gratuita.html') {
      initInscripcionGratuita(curso);
    } else if (page === 'confirmacion-gratuita.html') {
      initConfirmacionGratuita(curso);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCheckout);
  } else {
    initCheckout();
  }
})();
