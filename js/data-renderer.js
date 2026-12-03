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

  function getAcademiaIniciales(nombre) {
    const words = String(nombre || 'AC')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 1 && !['de', 'del', 'la', 'las', 'el', 'los', 'y', 'en'].includes(w.toLowerCase()));
    if (!words.length) return 'AC';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function buildCourseCardHTML(curso, index, savedBookmarks) {
    const col = (index % 3) + 1;
    const row = Math.floor(index / 3) + 1;
    const pct = Math.min(100, Math.max(8, Math.round((curso.inscriptos / curso.cupoMax) * 100)));
    const rightInset = 100 - pct;
    const isSaved = savedBookmarks.includes(curso.id);
    const detailHref = (isInPages ? '' : 'pages/') + 'detalle-curso.html?id=' + encodeURIComponent(curso.id);
    const cupoColor = curso.cuposUrgente ? 'text-[#d29049]' : 'text-[#42655b]';
    const barColor = curso.cuposUrgente ? 'bg-[#d29049]' : 'bg-[#42655b]';
    const disponiblesCard = Math.max(0, (curso.cupoMax || 20) - (curso.inscriptos || 0));
    const cupoLabel = disponiblesCard > 0 ? `${disponiblesCard} ${disponiblesCard === 1 ? 'cupo disponible' : 'cupos disponibles'}` : 'Cupo completo';
    const academiaIniciales = getAcademiaIniciales(curso.institucion);

    return `
      <div class="bg-white col-${col} content-stretch flex flex-col items-start justify-between justify-self-stretch overflow-clip relative rounded-[28px] row-${row} self-stretch h-full shadow-[0px_2px_8px_0px_rgba(23,59,50,0.04)]" data-curso-id="${escapeHtml(curso.id)}" data-rubro="${escapeHtml(curso.rubro)}" data-ciudad="${escapeHtml(curso.ciudad)}" data-modalidad="${escapeHtml(curso.modalidad)}" data-precio="${curso.precio}" data-rating="${curso.rating}" data-name="Article - Card ${index + 1}: ${escapeHtml(curso.titulo)}">
        <div class="content-stretch flex flex-col isolate items-start relative w-full">
          <div class="bg-[#e5f0eb] content-stretch flex flex-col items-start justify-center overflow-clip relative w-full z-[2]">
            <div class="h-[160px] relative shrink-0 w-full">
              <div class="absolute inset-0 overflow-hidden pointer-events-none">
                <img alt="${escapeHtml(curso.titulo)}" class="absolute h-full left-0 max-w-none top-0 w-full object-cover" src="${assetPrefix}${escapeHtml(curso.imagen)}">
              </div>
            </div>
            <div class="absolute content-stretch flex items-center left-[12px] top-[12px]">
              <div class="course-img-badge bg-[rgba(241,252,247,0.96)] content-stretch flex items-center px-[10px] py-[4px] relative rounded-[9999px] shrink-0">
                <div class="font-['Plus_Jakarta_Sans:Bold'] font-bold text-[#173b32] text-[11px] tracking-[0.7px] uppercase whitespace-nowrap">
                  <p class="leading-[16px]">${escapeHtml(curso.badgeModalidad)}</p>
                </div>
              </div>
            </div>
          </div>
          <div class="content-stretch flex flex-col gap-[6px] items-start pb-[14px] pt-[14px] px-[16px] relative w-full z-[1]">
            <div class="content-stretch flex flex-col items-start relative shrink-0 w-full">
              <div class="font-['Plus_Jakarta_Sans:Bold'] font-bold text-[#d29049] text-[11px] tracking-[0.55px] uppercase w-full" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                <p class="leading-[14px]">${escapeHtml(curso.rubro)}</p>
              </div>
            </div>
            <div class="overflow-clip relative w-full flex items-start" data-name="Heading 3" style="min-height:48px;">
              <div class="font-['Bricolage_Grotesque:Bold'] font-bold text-[#00251d] text-[18px] tracking-[-0.2px] relative w-full" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                <p class="leading-[24px] mb-0">${escapeHtml(curso.titulo)}</p>
              </div>
            </div>
            <div class="content-stretch flex gap-[5px] items-center relative w-full">
              <div class="h-[13.333px] relative shrink-0 w-[10.667px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/f65115ff-ee88-41a7-ba9e-77163a14ce3b.svg">
              </div>
              <div class="overflow-hidden relative flex-1 min-w-0">
                <div class="font-['Plus_Jakarta_Sans:Regular'] text-[#414845] text-[13px]" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  <p class="leading-[18px]" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(curso.sede)}</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex gap-[8px] items-center pt-[2px] relative shrink-0 w-full">
              <div class="bg-[#173b32] flex items-center justify-center rounded-[9999px] shrink-0 size-[24px] text-[10px] font-bold text-white">
                <span>${escapeHtml(academiaIniciales)}</span>
              </div>
              <div class="overflow-hidden flex-1 min-w-0">
                <div class="font-['Plus_Jakarta_Sans:Medium'] text-[#414845] text-[12.5px]" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  <p class="leading-[16px]" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(curso.institucion)}</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex items-center justify-between gap-[8px] pt-[6px] relative w-full">
              <div class="content-stretch flex gap-[4px] items-center relative min-w-0 flex-1">
                <div class="relative shrink-0 size-[12.5px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/5c81c570-e03b-42ac-8bc3-972e618243b1.svg">
                </div>
                <div class="font-['Plus_Jakarta_Sans:Regular'] text-[#414845] text-[12px] min-w-0" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  <p class="leading-[16px]" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(curso.duracion)}</p>
                </div>
              </div>
              <div class="content-stretch flex gap-[3px] items-center relative shrink-0">
                <div class="h-[11.083px] relative shrink-0 w-[11.667px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${assetPrefix}assets/f7568300-bd9d-4ac3-a05c-0bb5ffd86e02.svg">
                </div>
                <div class="font-['Plus_Jakarta_Sans:Bold'] font-bold text-[#d29049] text-[12px] whitespace-nowrap">
                  <p class="leading-[16px]">${curso.rating.toFixed(1)} (${curso.resenas})</p>
                </div>
              </div>
            </div>
            <div class="content-stretch flex flex-col gap-[4px] items-start pt-[6px] relative w-full" data-name="Micro progress cupos">
              <div class="content-stretch flex items-center justify-between relative w-full">
                <div class="font-['Plus_Jakarta_Sans:Bold'] font-bold ${cupoColor} text-[11px] whitespace-nowrap">
                  <p class="leading-[15px]">${escapeHtml(cupoLabel)}</p>
                </div>
                <div class="font-['Plus_Jakarta_Sans:Regular'] text-[#717975] text-[11px] whitespace-nowrap">
                  <p class="leading-[15px]">${curso.inscriptos}/${curso.cupoMax} inscriptos</p>
                </div>
              </div>
              <div class="bg-[#d9e6dc] h-[6px] overflow-clip relative rounded-[9999px] shrink-0 w-full">
                <div class="absolute ${barColor} rounded-[9999px]" style="top:0;bottom:0;left:0;right:${rightInset}%;"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="content-stretch flex items-center justify-between gap-[10px] pb-[16px] pt-[10px] px-[16px] relative w-full" style="border-top:1px solid rgba(23,59,50,0.06);">
          <div class="content-stretch flex flex-col items-start relative min-w-0">
            <div class="font-['Plus_Jakarta_Sans:Bold'] font-bold text-[#717975] text-[10.5px] tracking-[0.5px] uppercase whitespace-nowrap">
              <p class="leading-[14px]">${escapeHtml(curso.subtituloPrecio)}</p>
            </div>
            <div class="font-['Bricolage_Grotesque:Bold'] font-bold text-[#00251d] text-[24px] tracking-[-0.4px] whitespace-nowrap">
              <p class="leading-[28px]">${escapeHtml(curso.precioTexto)}</p>
            </div>
          </div>
          <a href="${detailHref}" data-curso-link="${escapeHtml(curso.id)}" class="bg-[#173b32] content-stretch cursor-pointer drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] flex flex-col items-center justify-center px-[16px] py-[10px] relative rounded-[9999px] shrink-0" data-name="Button" data-wired="true" data-interactive="true">
            <div class="font-['Plus_Jakarta_Sans:Bold'] font-bold text-[13px] text-center text-white tracking-[0.2px] whitespace-nowrap">
              <p class="leading-[16px]">Ver Detalle</p>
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

  function renderCursoDetalle(curso, academias) {
    if (!curso) return;
    selectCourseForNavigation(curso);

    document.title = `${curso.titulo} — capacitados.ar`;

    // Breadcrumbs & Header
    const acadHref = (isInPages ? '' : 'pages/') + 'detalle-academia.html?id=' + encodeURIComponent(curso.academiaId || 'fundacion-mirgor');
    setNodeText('39:8523', `${curso.institucion} (${curso.ciudad}, TDF)`);
    setNodeText('39:8540', curso.titulo);
    const breadcrumbAcadLink = document.querySelector('[data-node-id="39:8521"]');
    if (breadcrumbAcadLink) {
      if (breadcrumbAcadLink.tagName === 'A') breadcrumbAcadLink.setAttribute('href', acadHref);
      breadcrumbAcadLink.style.cursor = 'pointer';
      breadcrumbAcadLink.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = acadHref;
      });
    }
    setNodeText('29:1652', curso.rubro.toUpperCase());
    setNodeText('29:1655', curso.badgeModalidad);
    setNodeText('29:1657', curso.badgeDestacado);
    setNodeText('29:1660', curso.titulo);
    setNodeText('29:1662', curso.descripcion);
    setNodeText('29:1678', curso.institucion);
    const instructorBarEl = document.querySelector('[data-node-id="29:1679"]');
    if (instructorBarEl) instructorBarEl.style.display = 'none';

    // Hero image
    const heroImg = document.querySelector('[data-node-id="29:1686"] img');
    if (heroImg && curso.imagen) {
      heroImg.src = assetPrefix + curso.imagen;
      heroImg.alt = curso.titulo;
    }

    // Key Specs Grid (Desde / Hasta, Duración Total, Días y Horario)
    const disponibles = Math.max(0, curso.cupoMax - curso.inscriptos);
    const semanasMatch = String(curso.duracion || '').match(/(\d+)\s*semana/i);
    const diasMatch = String(curso.duracion || '').match(/(\d+)\s*d[ií]a/i);
    const startDate = new Date(2027, 2, 16); // 16 Mar 2027
    const endDate = new Date(startDate.getTime());
    if (semanasMatch) {
      endDate.setDate(endDate.getDate() + Number(semanasMatch[1]) * 7);
    } else if (diasMatch) {
      endDate.setDate(endDate.getDate() + Math.max(0, Number(diasMatch[1]) - 1));
    } else {
      endDate.setDate(endDate.getDate() + 28);
    }
    const fmtShortDate = (d) =>
      d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '');

    const totalHoras = (curso.temario || []).reduce((acc, m) => {
      const hm = String(m.horas || '').match(/(\d+)/);
      return acc + (hm ? Number(hm[1]) : 0);
    }, 0);
    const modCount = Array.isArray(curso.temario) ? curso.temario.length : 0;

    setNodeText('29:1708', curso.cohorte);
    setNodeText('29:1740', `Desde ${fmtShortDate(startDate)}`);
    setNodeText('29:1742', `Hasta ${fmtShortDate(endDate)}`);
    setNodeText('29:1718', curso.duracion);
    setNodeText(
      '29:1720',
      totalHoras > 0 ? `${modCount} módulos · ${totalHoras} horas de cursada` : `${modCount} módulos teórico-prácticos`
    );
    setNodeText('29:1729', curso.horarioCorto || curso.horario);
    setNodeText('29:1731', `Modalidad ${curso.modalidad} · ${curso.ciudad}`);

    // Syllabus Accordion (breve, conciso y sin emojis)
    const syllabusContainer = document.querySelector('[data-node-id="29:1815"]');
    if (syllabusContainer && Array.isArray(curso.temario)) {
      setNodeText('29:1814', `${curso.temario.length} módulos · ${curso.duracion}`);
      syllabusContainer.innerHTML = curso.temario
        .map((mod, idx) => {
          const isOpen = idx === 0;
          const itemsHtml = (mod.contenidos || [])
            .slice(0, 3)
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
              <div class="syllabus-body w-full px-[16px] md:px-[24px] pb-[18px] pt-[12px] bg-[#fafdfb]" style="display: ${isOpen ? 'block' : 'none'};">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-[14px] text-[13px] leading-[20px]">
                  <div>
                    <h5 class="font-bold text-[#173b32] text-[13px] uppercase tracking-[0.4px] mb-[6px]">Contenidos</h5>
                    <ul class="list-disc pl-[18px] space-y-[3px] text-[#414845]">${itemsHtml}</ul>
                  </div>
                  <div class="flex flex-col gap-[8px]">
                    <div class="bg-[#f0f8f4] p-[10px] rounded-[14px] border border-[#d2e7dc]">
                      <span class="font-bold text-[#173b32] block text-[12px] uppercase tracking-[0.4px] mb-[2px]">Práctica</span>
                      <p class="text-[#414845] text-[13px] leading-[18px]">${escapeHtml(mod.practica)}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-[8px] text-[12px]">
                      <span class="bg-[#d9e6dc] text-[#173b32] font-semibold px-[10px] py-[3px] rounded-full">${escapeHtml(mod.horas)}</span>
                      <span class="bg-[#d9e6dc] text-[#173b32] font-semibold px-[10px] py-[3px] rounded-full">${escapeHtml(mod.etiqueta)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>`;
        })
        .join('');
      wireSyllabusAccordions(syllabusContainer);
    }

    // Ocultar tarjeta de docente y mostrar la academia correspondiente
    const instCardEl = document.querySelector('[data-node-id="29:1864"]');
    if (instCardEl) instCardEl.style.display = 'none';

    const matchedAcademia = Array.isArray(academias)
      ? academias.find((a) => a.id === curso.academiaId)
      : null;

    // Academy Snapshot Card
    setNodeText('29:1906', matchedAcademia ? matchedAcademia.nombre : curso.institucion);
    setNodeText('29:1910', matchedAcademia ? matchedAcademia.ubicacion : `${curso.sede} · ${curso.ciudad}, Tierra del Fuego.`);
    setNodeText('29:1912', matchedAcademia ? matchedAcademia.subtitulo : `Academia responsable · ${curso.rubro}`);
    const acadLinkNode = document.querySelector('[data-node-id="29:1677"]');
    if (acadLinkNode) {
      acadLinkNode.style.cursor = 'pointer';
      acadLinkNode.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = acadHref;
      });
    }
    const acadSnapshotCard = document.querySelector('[data-node-id="29:1897"]');
    if (acadSnapshotCard) {
      const verPerfilBtn = acadSnapshotCard.querySelector('[data-node-id="29:1913"], a');
      if (verPerfilBtn) {
        if (verPerfilBtn.tagName === 'A') verPerfilBtn.setAttribute('href', acadHref);
        verPerfilBtn.style.cursor = 'pointer';
        verPerfilBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.location.href = acadHref;
        });
      }
    }

    // Sticky Checkout Sidebar
    const arsEl = document.querySelector('[data-node-id="29:1980"]');
    if (arsEl) arsEl.style.display = curso.precio > 0 ? 'flex' : 'none';
    setNodeText('29:1981', curso.precioTexto);
    setNodeText(
      '29:1985',
      curso.precio > 0 ? `Hasta ${curso.subtituloPrecio.toLowerCase()}` : 'Capacitación 100% gratuita'
    );
    setNodeText('29:1992', disponibles > 0 ? `${disponibles} ${disponibles === 1 ? 'cupo disponible' : 'cupos disponibles'}` : 'Cupo completo');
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

    // Inscribirme CTA link carries ?id= (flujo gratuito en 2 pasos si precio === 0)
    const inscribirmeBtn = document.querySelector('[data-node-id="29:2000"]');
    if (inscribirmeBtn) {
      const targetPage = Number(curso.precio) === 0 ? 'inscripcion-gratuita.html' : 'checkout-paso-1.html';
      const checkoutUrl = (isInPages ? '' : 'pages/') + targetPage + '?id=' + encodeURIComponent(curso.id);
      if (Number(curso.precio) === 0) {
        setNodeText('29:2003', 'Inscribirme Gratis');
      }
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

  function renderAcademiaPerfil(academia, cursos) {
    if (!academia) return;
    try {
      localStorage.setItem('capacitados_selected_academia', academia.id);
    } catch {}

    document.title = `${academia.nombre} — capacitados.ar`;

    const acadCursos = cursos.filter((c) => c.academiaId === academia.id);
    const iniciales = getAcademiaIniciales(academia.nombre);
    const shortTag = (academia.nombre.split(/[—\-:(]/)[0].trim().split(/\s+/).pop() || iniciales).slice(0, 10).toUpperCase();
    const firstBadge = academia.badges?.[0]?.texto || academia.rubros?.[0] || 'Academia verificada';
    const egresadosNum = (String(academia.egresados || '500').match(/[\d.]+/) || ['500'])[0];

    setNodeText('39:7656', `${academia.nombre} (${academia.ciudad}, TDF)`);
    setNodeText('39:7665', firstBadge);
    setNodeText('39:7669', `${academia.ciudad}, TDF`);
    setNodeText('39:7677', iniciales);
    setNodeText('39:7679', shortTag);
    setNodeText('39:7688', academia.subtitulo);
    setNodeText('39:7690', academia.nombre);
    setNodeText('39:7692', (academia.rubros || []).join(' · '));
    setNodeText('39:7707', academia.descripcion);
    setNodeText('39:7713', academia.nombre);
    setNodeText('39:7720', academia.ubicacion);
    setNodeText('39:7730', `Sede ${academia.ciudad}`);
    setNodeText('39:7732', academia.ubicacion);

    // Métricas dinámicas de la academia
    setNodeText('39:7745', `+${egresadosNum}`);
    setNodeText('39:7748', 'Egresados y alumnos');
    setNodeText('39:7751', String(acadCursos.length));
    setNodeText('39:7752', acadCursos.length === 1 ? 'curso' : 'cursos');
    setNodeText('39:7755', `Capacitaciones activas en ${academia.ciudad}`);
    setNodeText('39:7758', `${academia.rating}/5`);
    setNodeText('39:7761', 'Valoración promedio');
    setNodeText('39:7764', String((academia.sedes || [academia.ciudad]).length));
    setNodeText('39:7767', `Sedes: ${(academia.sedes || [academia.ciudad]).join(', ')}`);

    setNodeText('39:7774', `Inscripciones abiertas · ${academia.ciudad}, Tierra del Fuego`);

    // Scroll suave al hacer clic en "Explorar Talleres"
    const explorarBtn = document.querySelector('[data-node-id="39:7698"]');
    if (explorarBtn) {
      explorarBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const targetSection = document.getElementById('cursos-academia') || document.querySelector('[data-node-id="39:7768"]');
        if (targetSection) targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // Actualizar banner hero si la academia tiene cursos con imagen
    const heroBgImg = document.querySelector('[data-node-id="39:7659"] img');
    if (heroBgImg && acadCursos[0]?.imagen) {
      heroBgImg.src = assetPrefix + acadCursos[0].imagen;
    }

    // Convertir el campo de búsqueda estático en un <input> real
    let searchInput = document.getElementById('academia-search-input');
    const searchSlot = document.querySelector('[data-node-id="39:7783"]');
    if (!searchInput && searchSlot) {
      searchSlot.innerHTML = `<input id="academia-search-input" type="search" class="w-full bg-transparent border-0 outline-none text-[#141e1b] text-[15px] font-['Plus_Jakarta_Sans:Regular']" style="background:transparent;border:none;outline:none;width:100%;font-size:15px;color:#141e1b;" placeholder="" aria-label="Buscar cursos de esta academia">`;
      searchInput = document.getElementById('academia-search-input');
    }
    if (searchInput) {
      searchInput.placeholder = `Buscar en los cursos de ${academia.nombre}...`;
    }

    // Normalizar selector de modalidad para que sirva para cualquier academia
    const modalitySelect = document.querySelector('[data-node-id="39:7806"]');
    if (modalitySelect) {
      modalitySelect.innerHTML = `
        <option value="todas" selected>Modalidad: Todas</option>
        <option value="presencial">Presencial</option>
        <option value="hibrido">Híbrido / Semipresencial</option>
        <option value="online">Online</option>
      `;
    }

    // Estado de filtros internos de la academia
    const filterState = {
      query: '',
      rubro: 'todos',
      modalidad: 'todas'
    };

    // Construir tabs de categorías dinámicamente según los cursos de esta academia
    const filterTabsRow = document.querySelector('[data-node-id="39:7789"]');
    const dividerNode = document.querySelector('[data-node-id="39:7800"]');
    const uniqueRubros = Array.from(new Set(acadCursos.map((c) => c.rubro).filter(Boolean)));

    const renderFilterPills = () => {
      if (!filterTabsRow || !dividerNode) return;
      // Eliminar pills anteriores (todo lo que esté antes del divisor)
      while (filterTabsRow.firstChild && filterTabsRow.firstChild !== dividerNode) {
        filterTabsRow.removeChild(filterTabsRow.firstChild);
      }

      const pillsData = [
        { key: 'todos', label: `Todos los cursos (${acadCursos.length})` },
        ...uniqueRubros.map((r) => ({ key: r, label: r }))
      ];

      pillsData.forEach((pill) => {
        const isActive = filterState.rubro === pill.key;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `${
          isActive ? 'bg-[#173b32] text-white font-bold' : 'bg-[#e5f0eb] text-[#414845] font-medium'
        } cursor-pointer drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] flex items-center justify-center px-[16px] py-[8px] rounded-[9999px] shrink-0 text-[13px] tracking-[0.26px] border-0`;
        btn.textContent = pill.label;
        btn.addEventListener('click', () => {
          filterState.rubro = pill.key;
          renderFilterPills();
          applyAcademiaFilters();
        });
        filterTabsRow.insertBefore(btn, dividerNode);
      });
    };

    // Renderizar grilla de cursos filtrados de esta academia
    const acadGrid = document.querySelector('[data-node-id="39:7808"]');
    const applyAcademiaFilters = () => {
      if (!acadGrid) return;
      const q = filterState.query.trim().toLowerCase();
      const filtered = acadCursos.filter((c) => {
        if (filterState.rubro !== 'todos' && c.rubro !== filterState.rubro) return false;
        if (filterState.modalidad !== 'todas') {
          const modNorm = (c.modalidad || '').toLowerCase();
          if (filterState.modalidad === 'presencial' && !modNorm.includes('presencial') && !modNorm.includes('workshop')) return false;
          if (filterState.modalidad === 'presencial' && modNorm.includes('semipresencial')) return false;
          if (filterState.modalidad === 'hibrido' && !modNorm.includes('híbrido') && !modNorm.includes('hibrido') && !modNorm.includes('semipresencial')) return false;
          if (filterState.modalidad === 'online' && !modNorm.includes('online')) return false;
        }
        if (q) {
          const hay = `${c.titulo} ${c.rubro} ${c.modalidad} ${c.sede} ${c.descripcion}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      acadGrid.classList.remove('grid-cols-[repeat(2,minmax(0,1fr))]');
      acadGrid.classList.add('grid-cols-[repeat(2,minmax(0,1fr))]');

      if (!filtered.length) {
        acadGrid.innerHTML = `
          <div class="col-span-full bg-white rounded-[28px] p-[36px] text-center shadow-[0px_2px_8px_0px_rgba(23,59,50,0.04)]" style="grid-column: 1 / -1;">
            <p class="text-[#00251d] font-bold text-[18px] mb-[8px]">No encontramos cursos con esos filtros</p>
            <p class="text-[#556159] text-[14px] mb-[16px]">Probá limpiando la búsqueda o seleccionando otra modalidad.</p>
            <button type="button" id="academia-reset-filters" class="bg-[#173b32] text-white font-semibold px-[20px] py-[10px] rounded-[9999px] cursor-pointer border-0 text-[14px]">Ver todos los cursos</button>
          </div>`;
        const resetBtn = document.getElementById('academia-reset-filters');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            filterState.query = '';
            filterState.rubro = 'todos';
            filterState.modalidad = 'todas';
            if (searchInput) searchInput.value = '';
            if (modalitySelect) modalitySelect.value = 'todas';
            renderFilterPills();
            applyAcademiaFilters();
          });
        }
        return;
      }

      renderCursosGrid(filtered, acadGrid);
      Array.from(acadGrid.children).forEach((card, idx) => {
        card.classList.remove('col-1', 'col-2', 'col-3', 'row-1', 'row-2', 'row-3');
        card.classList.add(`col-${(idx % 2) + 1}`, `row-${Math.floor(idx / 2) + 1}`);
      });
    };

    renderFilterPills();
    applyAcademiaFilters();

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        filterState.query = searchInput.value;
        applyAcademiaFilters();
      });
    }

    const filterBtn = document.querySelector('[data-node-id="39:7786"]');
    if (filterBtn) {
      filterBtn.style.cursor = 'pointer';
      filterBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (searchInput) filterState.query = searchInput.value;
        applyAcademiaFilters();
      });
    }

    if (modalitySelect) {
      modalitySelect.addEventListener('change', () => {
        filterState.modalidad = modalitySelect.value;
        applyAcademiaFilters();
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
      } else if (currentPage === 'detalle-academia.html') {
        const [cursos, academias] = await Promise.all([loadCursos(), loadAcademias()]);
        const params = new URLSearchParams(window.location.search);
        const requestedId =
          params.get('id') ||
          (() => {
            try {
              return localStorage.getItem('capacitados_selected_academia');
            } catch {
              return null;
            }
          })() ||
          academias[0]?.id;
        const academia = academias.find((a) => a.id === requestedId) || academias[0];
        renderAcademiaPerfil(academia, cursos);
      } else if (currentPage === 'detalle-curso.html') {
        const [cursos, academias] = await Promise.all([loadCursos(), loadAcademias()]);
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
        renderCursoDetalle(curso, academias);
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
