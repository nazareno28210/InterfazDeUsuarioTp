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

  function showFieldError(inputEl, message) {
    if (!inputEl) return;
    const box = inputEl.closest('[data-name="Input"]') || inputEl.parentElement;
    if (!box) return;
    box.style.boxShadow = 'inset 0 0 0 2px #ba1a1a';
    const parent = box.parentElement;
    if (!parent) return;
    let err = parent.querySelector('.checkout-field-error');
    if (!err) {
      err = document.createElement('p');
      err.className = 'checkout-field-error';
      err.style.cssText = "color:#ba1a1a;font-size:12px;font-weight:600;margin-top:4px;padding-left:12px;font-family:'Plus Jakarta Sans',sans-serif;";
      parent.appendChild(err);
    }
    err.textContent = message;
  }

  function clearFieldError(box) {
    if (!box) return;
    box.style.boxShadow = '';
    const err = box.parentElement?.querySelector('.checkout-field-error');
    if (err) err.remove();
  }

  function formatCardNumber(digits) {
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function formatExpiry(digits) {
    if (digits.length <= 2) return digits;
    return digits.slice(0, 2) + '/' + digits.slice(2, 4);
  }

  function detectCardBrand(digits) {
    if (digits.startsWith('4')) return 'Visa Crédito';
    if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
    if (/^3[47]/.test(digits)) return 'American Express';
    return 'Tarjeta de Crédito';
  }

  async function resolveSelectedCourse() {
    const fallback = {
      id: 'procesos-industriales-mirgor',
      titulo: 'Introducción a Procesos Industriales y Manufactura Electrónica',
      institucion: 'Fundación Mirgor',
      precio: 32000,
      precioTexto: '$ 32.000'
    };
    try {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id') || localStorage.getItem('capacitados_selected_curso') || fallback.id;
      const res = await fetch('../data/cursos.json');
      if (!res.ok) return fallback;
      const cursos = await res.json();
      const found = cursos.find((c) => c.id === id) || cursos[0] || fallback;
      localStorage.setItem('capacitados_selected_curso', found.id);
      return found;
    } catch {
      return fallback;
    }
  }

  // ========================================================================
  // PASO 1: Datos Personales (sin datos pre-rellenados)
  // ========================================================================
  function initPaso1(curso) {
    const saved = getState();
    const basePrice = curso.precio;
    const cuota3 = Math.round(basePrice / 3);

    // Actualizar resumen lateral con el curso seleccionado
    setNodeText('39:9102', basePrice > 0 ? `${formatARS(basePrice)} ARS` : 'Gratuito');
    setNodeText('39:9120', basePrice > 0 ? formatARS(basePrice) : 'Gratuito');
    setNodeText('59:10809', basePrice > 0 ? `${formatARS(basePrice)} ARS` : 'Gratuito');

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

        window.location.href = 'checkout-paso-2.html';
      });
    });
  }

  // ========================================================================
  // PASO 2: Tarjeta (vacía, solo números, preview en vivo, cupón y cuotas)
  // ========================================================================
  function initPaso2(curso) {
    const saved = getState();
    const basePrice = curso.precio;
    let discountPercent = saved.discountPercent || 0;
    let couponCode = saved.couponCode || '';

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
        const couponBox = couponInput.closest('[data-name="Input"]');
        let msg = couponBox?.parentElement?.parentElement?.querySelector('.coupon-feedback');
        if (!msg && couponBox?.parentElement?.parentElement) {
          msg = document.createElement('p');
          msg.className = 'coupon-feedback';
          msg.style.cssText = "font-size:12px;font-weight:600;margin-top:6px;font-family:'Plus Jakarta Sans',sans-serif;";
          couponBox.parentElement.parentElement.appendChild(msg);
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
          showFieldError(cardExpiryInput, 'Ingresá un vencimiento válido (MM/AA).');
          valid = false;
        }
        if (cvv.length < 3 || cvv.length > 4) {
          showFieldError(cardCvvInput, 'Ingresá un código de seguridad de 3 o 4 dígitos.');
          valid = false;
        }

        if (!valid) {
          const firstErr = document.querySelector('.checkout-field-error');
          firstErr?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        const planCuotas = cuotasSelect?.value || `3 cuotas fijas de ${formatARS(Math.round((getState().totalFinal ?? basePrice) / 3))} ARS`;

        saveState({
          cardNumber: digits,
          cardLast4: digits.slice(-4),
          cardBrand: detectCardBrand(digits),
          cardHolder: holder,
          cardExpiry: expiry,
          planCuotas
        });

        window.location.href = 'checkout-paso-3.html';
      });
    });
  }

  // ========================================================================
  // PASO 3: Revisión Final — Mostrar todos los datos ingresados por el usuario
  // ========================================================================
  function initPaso3(curso) {
    const saved = getState();
    const total = saved.totalFinal !== undefined ? saved.totalFinal : curso.precio;
    const cuota3 = Math.round(total / 3);

    if (saved.nombre) setNodeText('39:9625', saved.nombre);
    if (saved.dni) setNodeText('39:9629', `DNI ${Number(saved.dni).toLocaleString('es-AR')}`);
    if (saved.email) setNodeText('39:9641', saved.email);
    if (saved.cardLast4) {
      setNodeText('39:9670', `${saved.cardBrand || 'Tarjeta de Crédito'} terminada en •••• ${saved.cardLast4}`);
    }
    if (saved.cardHolder) setNodeText('39:9672', saved.cardHolder);

    setNodeText('39:9679', total > 0 ? `${formatARS(cuota3)} ARS ` : 'Gratuito ');
    setNodeText('39:9727', total > 0 ? `Confirmar Inscripción y Pagar ${formatARS(total)} ARS` : 'Confirmar Inscripción Gratuita');
    setNodeText('39:9780', total > 0 ? `${formatARS(total)} ARS` : 'Gratuito');
    setNodeText('39:9800', total > 0 ? `${formatARS(total)} ` : 'Gratuito');
    setNodeText('59:10809', total > 0 ? `${formatARS(total)} ARS` : 'Gratuito');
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
    const medioPago = saved.cardLast4
      ? `${saved.cardBrand || 'Tarjeta de Crédito'} terminada en •••• ${saved.cardLast4}`
      : 'Pago online verificado';
    const planCuotas = saved.planCuotas || (total > 0 ? `1 pago de ${formatARS(total)} ARS` : 'Beca 100% (Sin arancel)');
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
      <span>Documento válido para presentar en sede · CAE Homologado</span>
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
    const total = saved.totalFinal !== undefined ? saved.totalFinal : curso.precio;
    const firstName = (saved.nombre || '').trim().split(/\s+/)[0];

    if (firstName) {
      setNodeText('39:9902', `¡Felicitaciones, ${firstName}! Tu vacante está confirmada.`);
    }
    if (saved.email) {
      const emailP = document.querySelector('[data-node-id="39:9904"] p');
      if (emailP) {
        emailP.innerHTML = `Te enviamos el comprobante fiscal y la constancia de matriculación oficial a <span class="font-bold text-[#141e1b]">${saved.email}</span>.`;
      }
    }
    setNodeText('39:9978', saved.cursoTitulo || curso.titulo);
    if (saved.nombre) setNodeText('39:10071', saved.nombre);
    if (saved.planCuotas) setNodeText('39:10076', saved.planCuotas);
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

  async function initCheckout() {
    const page = document.body.getAttribute('data-page') || '';
    if (!['checkout-paso-1.html', 'checkout-paso-2.html', 'checkout-paso-3.html', 'confirmacion.html'].includes(page)) {
      return;
    }
    const curso = await resolveSelectedCourse();
    if (page === 'checkout-paso-1.html') initPaso1(curso);
    else if (page === 'checkout-paso-2.html') initPaso2(curso);
    else if (page === 'checkout-paso-3.html') initPaso3(curso);
    else if (page === 'confirmacion.html') initConfirmacion(curso);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCheckout);
  } else {
    initCheckout();
  }
})();
