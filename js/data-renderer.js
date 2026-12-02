// ==========================================================================
// capacitados.ar — Carga Dinámica de Datos desde JSON (Cursos y Academias)
// ==========================================================================

(function () {
  const isInPages = window.location.pathname.includes('/pages/');
  const assetPrefix = isInPages ? '../' : '';
  const dataPrefix = isInPages ? '../data/' : 'data/';

  let cursosCache = null;
  let academiasCache = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function loadCursos() {
    if (cursosCache) return cursosCache;
    try {
      const res = await fetch(dataPrefix + 'cursos.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      cursosCache = await res.json();
      return cursosCache;
    } catch (err) {
      if (window.__CAPACITADOS_FALLBACK__?.cursos) {
        cursosCache = window.__CAPACITADOS_FALLBACK__.cursos;
        return cursosCache;
      }
      throw err;
    }
  }

  async function loadAcademias() {
    if (academiasCache) return academiasCache;
    try {
      const res = await fetch(dataPrefix + 'academias.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      academiasCache = await res.json();
      return academiasCache;
    } catch (err) {
      if (window.__CAPACITADOS_FALLBACK__?.academias) {
        academiasCache = window.__CAPACITADOS_FALLBACK__.academias;
        return academiasCache;
      }
      throw err;
    }
  }

  function getSavedBookmarks() {
    try {
      return JSON.parse(localStorage.getItem('capacitados_bookmarks') || '[]');
    } catch {
      return [];
    }
  }

  function toggleBookmark(cursoId, btnEl) {
    const saved = getSavedBookmarks();
    const idx = saved.indexOf(cursoId);
    if (idx >= 0) {
      saved.splice(idx, 1);
      btnEl.classList.remove('bookmark-saved');
    } else {
      saved.push(cursoId);
      btnEl.classList.add('bookmark-saved');
    }
    try {
      localStorage.setItem('capacitados_bookmarks', JSON.stringify(saved));
    } catch {}
  }

  function selectCourseForNavigation(curso) {
    try {
      localStorage.setItem('capacitados_selected_curso', curso.id);
    } catch {}
  }

  function buildCourseCardHTML(curso, index, savedBookmarks) {
    const col = (index % 3) + 1;
    const row = Math.floor(index / 3) + 1;
    const pct = Math.min(100, Math.max(8, Math.round((curso.inscriptos / curso.cupoMax) * 100)));
    const rightInset = 100 - pct;
    const isSaved = savedBookmarks.includes(curso.id);
    const detailHref = (isInPages ? '' : 'pages/') + 'detalle-curso.html?id=' + encodeURIComponent(curso.id);
    const cupoColor = curso.cuposUrgente ? 'text-[#ba1a1a]' : 'text-[#42655b]';
    const barColor = curso.cuposUrgente ? 'bg-[#d29049]' : 'bg-[#42655b]';

    return `
      <div class="bg-white col-${col} content-stretch flex flex-col items-start justify-between justify-self-stretch overflow-clip relative rounded-[32px] row-${row} self-start shadow-[0px_2px_8px_0px_rgba(23,59,50,0.04)]" data-curso-id="${escapeHtml(curso.id)}" data-rubro="${escapeHtml(curso.rubro)}" data-ciudad="${escapeHtml(curso.ciudad)}" data-modalidad="${escapeHtml(curso.modalidad)}" data-precio="${curso.precio}" data-rating="${curso.rating}" data-name="Article - Card ${index + 1}: ${escapeHtml(curso.titulo)}">
        <div class="content-stretch flex flex-col isolate items-start relative w-full">
          <div class="bg-[#e5f0eb] content-stretch flex flex-col items-start justify-center overflow-clip relative w-full z-[2]">
            <div class="h-[160.11px] relative shrink-0 w-full">
              <div class="absolute inset-0 overflow-hidden pointer-events-none">
                <img alt="${escapeHtml(curso.titulo)}" class="absolute h-full left-0 max-w-none top-0 w-full object-cover" src="${assetPrefix}${escapeHtml(curso.imagen)}">
              </div>
            </div>
            <div class="absolute content-stretch flex flex-col gap-[6px] items-start justify-center left-[12px] top-[12px] max-w-[calc(100%-56px)]">
              <div class="bg-[#d9e6dc] content-stretch flex flex-col items-start px-[10px] py-[4px] relative rounded-[9999px] shrink-0">
                <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[#5b675f] text-[16px] tracking-[0.8px] uppercase whitespace-nowrap">
                  <p class="leading-[24px]">${escapeHtml(curso.badgeModalidad)}</p>
                </div>
              </div>
              <div class="bg-[#ffdcbd] content-stretch flex flex-col items-start px-[10px] py-[4px] relative rounded-[9999px] shrink-0">
                <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[#2c1600] text-[16px]">
                  <p class="leading-[24px]">${escapeHtml(curso.badgeDestacado)}</p>
                </div>
              </div>
            </div>
            <button type="button" class="absolute bg-[rgba(241,252,247,0.9)] content-stretch flex items-center justify-center right-[12.01px] rounded-[9999px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] size-[32px] top-[12px] ${isSaved ? 'bookmark-saved' : ''}" data-name="Button - Guardar curso" data-bookmark-id="${escapeHtml(curso.id)}" title="Guardar curso" aria-label="Guardar curso">
              <div class="h-[13.5px] relative shrink-0 w-[10.5px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/461fea0f-aace-47fb-85f5-34ab80ebbb62.svg">
              </div>
            </button>
          </div>
          <div class="content-stretch flex flex-col gap-[4px] items-start pb-[16px] pt-[15px] px-[16px] relative w-full z-[1]">
            <div class="content-stretch flex flex-col items-start relative shrink-0 w-full">
              <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[#d29049] text-[11px] tracking-[0.55px] uppercase w-full">
                <p class="leading-[13.2px]">${escapeHtml(curso.institucion)}</p>
              </div>
            </div>
            <div class="overflow-clip relative w-full flex items-center" data-name="Heading 3">
              <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic text-[#00251d] text-[20px] tracking-[-0.2px] relative">
                <p class="leading-[27.5px] mb-0">${escapeHtml(curso.titulo)}</p>
              </div>
            </div>
            <div class="content-stretch flex gap-[4px] items-center relative w-full">
              <div class="h-[13.333px] relative shrink-0 w-[10.667px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/f65115ff-ee88-41a7-ba9e-77163a14ce3b.svg">
              </div>
              <div class="overflow-clip relative flex items-center">
                <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic overflow-hidden text-[#414845] text-[14px] text-ellipsis relative">
                  <p class="leading-[20.3px]">${escapeHtml(curso.sede)}</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex gap-[8px] items-center pt-[4px] relative shrink-0 w-full">
              <div class="bg-[#173b32] flex items-center justify-center rounded-[9999px] shrink-0 size-[24px] text-[10px] font-bold text-white">
                <span>${escapeHtml(curso.docenteIniciales)}</span>
              </div>
              <div class="content-stretch flex flex-col items-start relative shrink-0">
                <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic relative shrink-0 text-[#414845] text-[12px]">
                  <p class="leading-[16px]">${escapeHtml(curso.docente)}</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex items-center justify-between pt-[8px] relative w-full responsive-wrap-mobile">
              <div class="content-stretch flex gap-[4px] items-center relative">
                <div class="relative shrink-0 size-[12.5px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/5c81c570-e03b-42ac-8bc3-972e618243b1.svg">
                </div>
                <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic relative text-[#414845] text-[12px]">
                  <p class="leading-[16px]">${escapeHtml(curso.horario)}</p>
                </div>
              </div>
              <div class="content-stretch flex gap-[2px] items-center relative shrink-0">
                <div class="h-[11.083px] relative shrink-0 w-[11.667px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/f7568300-bd9d-4ac3-a05c-0bb5ffd86e02.svg">
                </div>
                <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[#d29049] text-[12px] whitespace-nowrap">
                  <p class="leading-[16px]">${curso.rating.toFixed(1)} (${curso.resenas})</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex flex-col gap-[4px] items-start pt-[8px] relative w-full" data-name="Micro progress cupos">
              <div class="content-stretch flex items-start justify-between pr-[0.01px] relative w-full responsive-wrap-mobile">
                <div class="content-stretch flex flex-col items-start relative self-stretch shrink-0">
                  <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 ${cupoColor} text-[11px]">
                    <p class="leading-[16.5px]">${escapeHtml(curso.cuposTexto)}</p>
                  </div>
                </div>
                <div class="content-stretch flex flex-col items-start relative self-stretch shrink-0">
                  <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic relative shrink-0 text-[#717975] text-[11px] whitespace-nowrap">
                    <p class="leading-[16.5px]">${curso.inscriptos}/${curso.cupoMax} inscriptos</p>
                  </div>
                </div>
              </div>
              <div class="bg-[#d9e6dc] h-[6px] overflow-clip relative rounded-[9999px] shrink-0 w-full">
                <div class="absolute ${barColor} rounded-[9999px]" style="top:0;bottom:0;left:0;right:${rightInset}%;"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="content-stretch flex items-center justify-between pb-[16px] pl-[16px] pr-[16.01px] relative w-full responsive-wrap-mobile">
          <div class="content-stretch flex flex-col items-start pb-[2.5px] relative">
            <div class="content-stretch flex flex-col items-start mb-[-0.5px] relative shrink-0 w-full">
              <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic relative shrink-0 text-[#717975] text-[11px] uppercase">
                <p class="leading-[16.5px]">${escapeHtml(curso.subtituloPrecio)}</p>
              </div>
            </div>
            <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[#00251d] text-[28px] tracking-[-0.56px] whitespace-nowrap">
              <p class="leading-[28px]">${escapeHtml(curso.precioTexto)}</p>
            </div>
          </div>
          <a href="${detailHref}" data-curso-link="${escapeHtml(curso.id)}" class="bg-[#173b32] content-stretch cursor-pointer drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] flex flex-col items-center justify-center px-[16px] py-[10px] relative rounded-[9999px] shrink-0" data-name="Button" data-wired="true" data-interactive="true">
            <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[13px] text-center text-white tracking-[0.26px] whitespace-nowrap">
              <p class="leading-[16.9px]">Ver Detalle</p>
            </div>
          </a>
        </div>
      </div>`;
  }

  function renderCursosGrid(cursos, gridContainer) {
    if (!gridContainer) return;
    const savedBookmarks = getSavedBookmarks();

    if (!cursos.length) {
      gridContainer.style.gridTemplateRows = 'auto';
      gridContainer.innerHTML = `
        <div class="col-span-3 bg-white rounded-[28px] p-[36px] text-center shadow-[0px_2px_8px_0px_rgba(23,59,50,0.05)] w-full" style="grid-column: 1 / -1;">
          <p class="text-[#00251d] font-bold text-[20px] mb-[8px]">No encontramos cursos con esos filtros</p>
          <p class="text-[#414845] text-[14px]">Probá quitando algún filtro o cambiando el término de búsqueda para ver todas las capacitaciones disponibles en Tierra del Fuego.</p>
        </div>`;
      return;
    }

    gridContainer.style.gridTemplateRows = 'auto';
    gridContainer.innerHTML = cursos.map((c, i) => buildCourseCardHTML(c, i, savedBookmarks)).join('');

    gridContainer.querySelectorAll('[data-bookmark-id]').forEach((btn) => {
      btn.setAttribute('data-interactive', 'true');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleBookmark(btn.getAttribute('data-bookmark-id'), btn);
      });
    });

    gridContainer.querySelectorAll('[data-curso-link]').forEach((link) => {
      link.addEventListener('click', () => {
        const id = link.getAttribute('data-curso-link');
        const found = cursos.find((c) => c.id === id);
        if (found) selectCourseForNavigation(found);
      });
    });
  }

  function buildAcademiaCardHTML(acad, index) {
    const col = (index % 2) + 1;
    const row = Math.floor(index / 2) + 1;

    const badgesHTML = (acad.badges || [])
      .map((b) => {
        const bgClass = b.tipo === 'verde' ? 'bg-[#d9e6dc]' : b.tipo === 'naranja' ? 'bg-[#ffdcbd]' : 'bg-[#dfebe6]';
        const txtClass = b.tipo === 'verde' ? 'text-[#131e18]' : b.tipo === 'naranja' ? 'text-[#2c1600]' : 'text-[#414845]';
        const iconHTML = b.icono
          ? `<div class="h-[14px] relative shrink-0 w-[14px]"><img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}${escapeHtml(b.icono)}"></div>`
          : '';
        return `
          <div class="${bgClass} content-stretch flex gap-[4px] items-center px-[12px] py-[4px] relative rounded-[9999px] self-stretch shrink-0">
            ${iconHTML}
            <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Bold'] font-bold justify-center leading-[0] relative shrink-0 ${txtClass} text-[11px] tracking-[0.44px] whitespace-nowrap">
              <p class="leading-[13.2px]">${escapeHtml(b.texto)}</p>
            </div>
          </div>`;
      })
      .join('');

    const espHTML = (acad.especialidades || [])
      .map(
        (esp) => `
          <div class="bg-white content-stretch flex flex-col items-start px-[10px] py-[4px] rounded-[6px] relative w-full">
            <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Regular'] font-normal justify-center leading-[0] relative shrink-0 text-[#141e1b] text-[14px]">
              <p class="leading-[20.3px]">${escapeHtml(esp)}</p>
            </div>
          </div>`
      )
      .join('');

    const ctaHref = (isInPages ? '' : 'pages/') + acad.ctaHref;

    return `
      <div class="bg-white col-${col} content-stretch drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] flex flex-col justify-between gap-[20px] items-start justify-self-stretch p-[24px] relative rounded-[32px] row-${row} self-stretch" data-academia-id="${escapeHtml(acad.id)}" data-name="Article - FICHA ${index + 1}: ${escapeHtml(acad.nombre)}">
        <div class="content-stretch flex flex-col items-start pb-[8px] relative w-full">
          <div class="content-stretch flex items-start justify-between pb-[8px] relative w-full gap-[12px]">
            <div class="content-stretch flex flex-col items-start relative">
              <div class="content-stretch flex flex-col items-start relative w-full">
                <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Bold'] font-bold justify-center leading-[0] relative text-[#414845] text-[11px] tracking-[0.55px] uppercase">
                  <p class="leading-[13.2px]">${escapeHtml(acad.subtitulo)}</p>
                </div>
              </div>
              <div class="content-stretch flex flex-col items-start pt-[3px] relative shrink-0 w-full">
                <div class="[word-break:break-word] flex flex-col font-['Bricolage_Grotesque:SemiBold'] font-semibold justify-center leading-[0] relative shrink-0 text-[#00251d] text-[24px] tracking-[-0.24px] w-full">
                  <p class="leading-[31.2px]">${escapeHtml(acad.nombre)}</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex items-center justify-center relative rounded-[9999px] shrink-0 size-[48px]">
              <div aria-hidden class="absolute bg-[#dfebe6] inset-0 pointer-events-none rounded-[9999px]"></div>
              <div class="h-[21.59px] relative shrink-0 w-[21.037px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}${escapeHtml(acad.icono)}">
              </div>
            </div>
          </div>
          <div class="content-stretch flex gap-[6px] items-center pb-[8px] relative w-full">
            <div class="h-[15px] relative shrink-0 w-[12px]">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/e2a11285-267f-496b-9180-81975a81955d.svg">
            </div>
            <div class="content-stretch flex flex-col items-start overflow-clip relative">
              <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Regular'] font-normal justify-center leading-[0] relative text-[#414845] text-[14px]">
                <p class="leading-[20.3px]">${escapeHtml(acad.ubicacion)}</p>
              </div>
            </div>
          </div>
          <div class="content-stretch flex flex-wrap gap-[8px] items-start pb-[16px] relative w-full responsive-wrap-mobile">
            ${badgesHTML}
          </div>
          <div class="content-stretch flex flex-col items-start pb-[16px] relative w-full">
            <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Regular'] font-normal justify-center leading-[0] relative text-[#414845] text-[16px] w-full">
              <p class="leading-[26px]">${escapeHtml(acad.descripcion)}</p>
            </div>
          </div>
          <div class="bg-[#ebf6f1] content-stretch flex flex-col gap-[8px] items-start p-[14px] rounded-[16px] relative w-full">
            <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Bold'] font-bold justify-center leading-[0] relative text-[#141e1b] text-[11px] tracking-[0.55px] uppercase w-full">
              <p class="leading-[13.2px]">ESPECIALIDADES DESTACADAS:</p>
            </div>
            <div class="relative w-full flex flex-col items-start gap-[8px]">
              ${espHTML}
            </div>
          </div>
        </div>
        <div class="content-stretch flex flex-col items-start pt-[8px] relative w-full">
          <div class="content-stretch flex items-center justify-between pb-[12px] relative w-full responsive-wrap-mobile">
            <div class="content-stretch flex gap-[4px] items-center relative shrink-0">
              <div class="h-[14.25px] relative shrink-0 w-[15px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/e171eae4-bb50-4800-bd82-cc24cddb4b45.svg">
              </div>
              <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Bold'] font-bold justify-center leading-[0] relative shrink-0 text-[#141e1b] text-[14px] whitespace-nowrap">
                <p class="leading-[20.3px]">${acad.rating}</p>
              </div>
              <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Regular'] font-normal justify-center leading-[0] relative shrink-0 text-[#414845] text-[14px] whitespace-nowrap">
                <p class="leading-[20.3px]">(${escapeHtml(acad.egresados)})</p>
              </div>
            </div>
            <div class="content-stretch flex gap-[6px] items-center relative">
              <div class="bg-[#ffb86e] relative rounded-[9999px] shrink-0 size-[8px]"></div>
              <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:Bold'] font-bold justify-center leading-[0] relative text-[#173b32] text-[13px] tracking-[0.26px]">
                <p class="leading-[16.9px]">${escapeHtml(acad.capacitacionesActivas)}</p>
              </div>
            </div>
          </div>
          <a href="${ctaHref}" class="bg-[#173b32] content-stretch cursor-pointer drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] flex gap-[8px] items-center justify-center px-[24px] py-[12px] relative rounded-[9999px] w-full" data-wired="true" data-interactive="true">
            <div class="[word-break:break-word] flex flex-col font-['Plus_Jakarta_Sans:SemiBold'] font-semibold justify-center leading-[0] relative text-[15px] text-left text-white tracking-[0.15px]">
              <p class="leading-[19.5px]">${escapeHtml(acad.ctaTexto)}</p>
            </div>
            <div class="relative shrink-0 size-[12px]">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/07ca61a7-821f-4189-ae29-226d28869878.svg">
            </div>
          </a>
        </div>
      </div>`;
  }

  function renderAcademiasGrid(academias, container) {
    if (!container) return;
    container.style.gridTemplateRows = 'auto';
    if (!academias.length) {
      container.innerHTML = `
        <div class="bg-white rounded-[28px] p-[36px] text-center shadow-[0px_2px_8px_0px_rgba(23,59,50,0.05)] w-full" style="grid-column: 1 / -1;">
          <p class="text-[#00251d] font-bold text-[20px] mb-[8px]">No encontramos academias con esos filtros</p>
          <p class="text-[#414845] text-[14px]">Probá limpiando el buscador o seleccionando otra ubicación o rubro.</p>
        </div>`;
      return;
    }
    container.innerHTML = academias.map((a, i) => buildAcademiaCardHTML(a, i)).join('');
  }

  function setNodeText(nodeId, text) {
    const el = document.querySelector(`[data-node-id="${nodeId}"] p`);
    if (el && text !== undefined && text !== null) {
      el.textContent = text;
    }
  }

  function wireSyllabusAccordions(root) {
    (root || document).querySelectorAll('.syllabus-card').forEach((card) => {
      const header = card.querySelector('.syllabus-header');
      const body = card.querySelector('.syllabus-body');
      if (!header || !body || header.hasAttribute('data-accordion-wired')) return;

      header.setAttribute('data-accordion-wired', 'true');
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-expanded', card.classList.contains('is-open') ? 'true' : 'false');

      const toggleCard = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        const isOpen = card.classList.toggle('is-open');
        body.style.display = isOpen ? 'block' : 'none';
        header.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      };

      header.addEventListener('click', toggleCard);
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') toggleCard(e);
      });
    });
  }

  function renderCursoDetalle(curso) {
    if (!curso) return;
    selectCourseForNavigation(curso);

    document.title = `${curso.titulo} — capacitados.ar`;

    // Breadcrumbs & Header
    setNodeText('29:1625', `${curso.institucion} (${curso.ciudad})`);
    setNodeText('29:1630', curso.titulo);
    setNodeText('29:1652', curso.rubro.toUpperCase());
    setNodeText('29:1655', curso.badgeModalidad);
    setNodeText('29:1657', curso.badgeDestacado);
    setNodeText('29:1660', curso.titulo);
    setNodeText('29:1662', curso.descripcion);
    setNodeText('29:1674', curso.institucion);
    setNodeText('29:1680', `${curso.docente} (${curso.docenteCargo.split('·')[0].trim()})`);

    // Hero image
    const heroImg = document.querySelector('[data-node-id="29:1686"] img');
    if (heroImg && curso.imagen) {
      heroImg.src = assetPrefix + curso.imagen;
      heroImg.alt = curso.titulo;
    }

    // Key Specs Grid
    const disponibles = Math.max(0, curso.cupoMax - curso.inscriptos);
    setNodeText('29:1708', curso.cohorte);
    setNodeText('29:1718', curso.duracion);
    setNodeText('29:1729', curso.horarioCorto || curso.horario);
    setNodeText('29:1742', `Cohorte ${curso.ciudad}`);
    setNodeText('29:1751', `${curso.cupoMax} alumnos`);
    setNodeText('29:1753', disponibles > 0 ? `¡Quedan ${disponibles} vacantes!` : 'Lista de espera abierta');
    setNodeText('29:1773', curso.institucion);
    setNodeText('29:1775', curso.sede);

    // Syllabus Accordion
    const syllabusContainer = document.querySelector('[data-node-id="29:1815"]');
    if (syllabusContainer && Array.isArray(curso.temario)) {
      setNodeText('29:1814', `${curso.temario.length} Módulos • Clases prácticas • Certificación oficial`);
      syllabusContainer.innerHTML = curso.temario
        .map((mod, idx) => {
          const isOpen = idx === 0;
          const itemsHtml = (mod.contenidos || [])
            .map((item) => `<li>${escapeHtml(item)}</li>`)
            .join('');
          return `
            <div class="bg-white content-stretch flex flex-col items-start overflow-clip relative rounded-[24px] md:rounded-[32px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] w-full syllabus-card ${isOpen ? 'is-open' : ''}">
              <div class="content-stretch flex items-center justify-between p-[16px] md:p-[20px] relative shrink-0 w-full syllabus-header">
                <div class="content-stretch flex gap-[12px] items-center relative">
                  <div class="bg-[#d9e6dc] content-stretch flex items-center justify-center pb-[3px] pt-[2px] relative rounded-[9999px] shrink-0 size-[34px] syllabus-badge-num">
                    <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative shrink-0 text-[#173b32] text-[18px] md:text-[20px] text-center tracking-[-0.2px] whitespace-nowrap">
                      <p class="leading-[27px]">${mod.numero}</p>
                    </div>
                  </div>
                  <div class="content-stretch flex flex-col items-start relative">
                    <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Bold'] justify-center leading-[0] not-italic relative text-[#00251d] text-[17px] md:text-[20px] tracking-[-0.2px]">
                      <p class="leading-[24px] md:leading-[27px]">${escapeHtml(mod.titulo)}</p>
                    </div>
                    <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic relative text-[#414845] text-[13px] md:text-[14px]">
                      <p class="leading-[19px] md:leading-[20.3px]">${escapeHtml(mod.subtitulo)}</p>
                    </div>
                  </div>
                </div>
                <div class="h-[7.4px] relative shrink-0 w-[12px] syllabus-chevron">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/8932f4cf-d8c1-4b70-8f1a-39ca0cd82931.svg">
                </div>
              </div>
              <div class="syllabus-body w-full px-[16px] md:px-[24px] pb-[20px] pt-[14px] bg-[#fafdfb]" style="display: ${isOpen ? 'block' : 'none'};">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-[16px] text-[13.5px] leading-[21px]">
                  <div>
                    <h5 class="font-bold text-[#173b32] text-[14px] mb-[8px] flex items-center gap-[6px]">
                      <span>📌</span> Contenidos Teórico-Prácticos
                    </h5>
                    <ul class="list-disc pl-[20px] space-y-[4px] text-[#414845]">${itemsHtml}</ul>
                  </div>
                  <div class="flex flex-col gap-[10px]">
                    <div class="bg-[#f0f8f4] p-[12px] rounded-[16px] border border-[#d2e7dc]">
                      <span class="font-bold text-[#173b32] block text-[13px] mb-[2px]">🛠️ Práctica Aplicada</span>
                      <p class="text-[#414845] text-[13px] leading-[19px]">${escapeHtml(mod.practica)}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-[8px] text-[12px]">
                      <span class="bg-[#d9e6dc] text-[#173b32] font-semibold px-[10px] py-[3px] rounded-full">⏱️ ${escapeHtml(mod.horas)}</span>
                      <span class="bg-[#d9e6dc] text-[#173b32] font-semibold px-[10px] py-[3px] rounded-full">🎯 ${escapeHtml(mod.etiqueta)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>`;
        })
        .join('');
      wireSyllabusAccordions(syllabusContainer);
    }

    // Instructor Profile Card
    setNodeText('29:1875', curso.docente);
    setNodeText('29:1877', curso.docenteCargo);
    setNodeText('29:1879', curso.docenteBio);
    const instImg = document.querySelector('[data-node-id="29:1866"] img');
    if (instImg && curso.docenteAvatar) {
      instImg.src = assetPrefix + curso.docenteAvatar;
      instImg.alt = curso.docente;
    }

    // Academy Snapshot Card
    const acadCardTitle = document.querySelector('[data-node-id="29:1897"] [data-node-id="29:1904"] p');
    if (acadCardTitle) acadCardTitle.textContent = curso.institucion;

    // Sticky Checkout Sidebar
    const arsEl = document.querySelector('[data-node-id="29:1980"]');
    if (arsEl) arsEl.style.display = curso.precio > 0 ? 'flex' : 'none';
    setNodeText('29:1981', curso.precioTexto);
    setNodeText(
      '29:1985',
      curso.precio > 0 ? `Hasta ${curso.subtituloPrecio.toLowerCase()}` : 'Capacitación 100% becada sin arancel'
    );
    setNodeText('29:1992', disponibles > 0 ? `¡Últimos ${disponibles} cupos disponibles!` : 'Cupo completo');
    setNodeText('29:1994', `${curso.inscriptos}/${curso.cupoMax} reservados`);
    const barFill = document.querySelector('[data-node-id="29:1996"]');
    if (barFill) {
      const pct = Math.min(100, Math.round((curso.inscriptos / curso.cupoMax) * 100));
      barFill.style.right = `${100 - pct}%`;
    }

    // Includes list
    const includesList = document.querySelector('[data-node-id="29:2022"]');
    if (includesList && Array.isArray(curso.incluye)) {
      includesList.innerHTML = curso.incluye
        .map(
          (inc) => `
            <div class="content-stretch flex gap-[8px] items-start relative w-full">
              <div class="h-[15.333px] relative shrink-0 w-[13.333px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/b8c9fb59-48b6-4a2d-96b2-149f5235776d.svg">
              </div>
              <div class="[word-break:break-word] flex flex-col font-['Liberation_Serif:Regular'] justify-center leading-[0] not-italic relative text-[#414845] text-[14px]">
                <p class="leading-[20.3px]">${escapeHtml(inc)}</p>
              </div>
            </div>`
        )
        .join('');
    }

    // Inscribirme CTA link carries ?id=
    const inscribirmeBtn = document.querySelector('[data-node-id="29:2000"]');
    if (inscribirmeBtn) {
      const checkoutUrl = (isInPages ? '' : 'pages/') + 'checkout-paso-1.html?id=' + encodeURIComponent(curso.id);
      inscribirmeBtn.setAttribute('href', checkoutUrl);
      inscribirmeBtn.setAttribute('data-wired', 'true');
      inscribirmeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        selectCourseForNavigation(curso);
        window.location.href = checkoutUrl;
      });
    }
  }

  async function initDataRenderer() {
    const currentPage = document.body.getAttribute('data-page') || 'index.html';

    try {
      if (currentPage === 'explorar-cursos.html') {
        const cursos = await loadCursos();
        const gridContainer = document.querySelector('[data-node-id="32:6523"]');
        const params = new URLSearchParams(window.location.search);
        const filtroParam = (params.get('filtro') || '').toLowerCase();
        const academiaParam = params.get('academia') || '';

        let iniciales = cursos;
        if (filtroParam === 'gastronomia') {
          iniciales = cursos.filter((c) => c.rubro.toLowerCase().includes('gastronom'));
        } else if (academiaParam) {
          iniciales = cursos.filter((c) => c.academiaId === academiaParam);
        }

        renderCursosGrid(iniciales, gridContainer);

        const counterP = document.querySelector('[data-node-id="32:6324"] p');
        if (counterP) {
          counterP.textContent = `${iniciales.length} capacitaciones activas en Tierra del Fuego`;
        }

        // Notify app.js that JSON catalog is ready
        document.dispatchEvent(new CustomEvent('capacitados:cursosLoaded', { detail: { cursos } }));
      } else if (currentPage === 'academias.html') {
        const academias = await loadAcademias();
        const acadGrid = document.querySelector('[data-node-id="32:7149"]');
        renderAcademiasGrid(academias, acadGrid);
        document.dispatchEvent(new CustomEvent('capacitados:academiasLoaded', { detail: { academias } }));
      } else if (currentPage === 'academia-mirgor.html') {
        const cursos = await loadCursos();
        const mirgorCursos = cursos.filter(
          (c) => c.academiaId === 'fundacion-mirgor' || (c.institucion || '').toLowerCase().includes('mirgor')
        );
        const mirgorGrid = document.querySelector('[data-node-id="39:7808"]');
        if (mirgorGrid && mirgorCursos.length) {
          mirgorGrid.classList.remove('grid-cols-[repeat(2,minmax(0,1fr))]');
          mirgorGrid.classList.add('grid-cols-[repeat(2,minmax(0,1fr))]');
          renderCursosGrid(mirgorCursos, mirgorGrid);
          // Re-index 2-column grid positions cleanly
          Array.from(mirgorGrid.children).forEach((card, idx) => {
            card.classList.remove('col-1', 'col-2', 'col-3', 'row-1', 'row-2', 'row-3');
            card.classList.add(`col-${(idx % 2) + 1}`, `row-${Math.floor(idx / 2) + 1}`);
          });
          const countPillP = document.querySelector('[data-node-id="39:7798"] p');
          if (countPillP) countPillP.textContent = `Todos los cursos (${mirgorCursos.length})`;
        }
      } else if (currentPage === 'detalle-curso.html') {
        const cursos = await loadCursos();
        const params = new URLSearchParams(window.location.search);
        const requestedId =
          params.get('id') ||
          (() => {
            try {
              return localStorage.getItem('capacitados_selected_curso');
            } catch {
              return null;
            }
          })() ||
          cursos[0]?.id;
        const curso = cursos.find((c) => c.id === requestedId) || cursos[0];
        renderCursoDetalle(curso);
      }
    } catch (err) {
      console.warn('[capacitados.ar] No se pudo cargar el JSON dinámicamente (verificá usar Live Server o GitHub Pages):', err);
    }
  }

  window.CapacitadosData = {
    loadCursos,
    loadAcademias,
    renderCursosGrid,
    renderAcademiasGrid,
    renderCursoDetalle,
    selectCourseForNavigation
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDataRenderer);
  } else {
    initDataRenderer();
  }
})();
