// ==========================================================================
// capacitados.ar — Motor de Búsqueda y Filtros Reales (Cursos & Academias)
// ==========================================================================

(function () {
  window.CapacitadosFiltersActive = true;

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function cleanText(el) {
    return (el?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  // Modal de filtros reutilizable SOLO para móvil (<= 900px, en PC es invisible por CSS)
  function setupMobileFilterDrawer({ panelEl, triggerHostEl, insertBeforeEl, onClear, singularLabel, pluralLabel }) {
    if (!panelEl || !triggerHostEl) return { update: () => {} };
    if (panelEl.dataset.mobileDrawerReady === 'true') return { update: () => {} };
    panelEl.dataset.mobileDrawerReady = 'true';
    panelEl.classList.add('mobile-filter-drawer');

    // Envolver los hijos existentes en .mobile-filter-modal-body sin perder event listeners
    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'mobile-filter-modal-body w-full flex flex-col gap-[16px]';
    while (panelEl.firstChild) {
      bodyWrap.appendChild(panelEl.firstChild);
    }

    const header = document.createElement('div');
    header.className = 'mobile-filter-modal-header';
    header.innerHTML = `
      <h3 class="mobile-filter-modal-title">Filtros</h3>
      <div class="mobile-filter-modal-actions">
        <button type="button" class="mobile-filter-modal-clear">Limpiar</button>
        <button type="button" class="mobile-filter-modal-close" aria-label="Cerrar filtros"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
      </div>`;

    const footer = document.createElement('div');
    footer.className = 'mobile-filter-modal-footer';
    footer.innerHTML = `<button type="button" class="mobile-filter-modal-apply">Ver resultados</button>`;

    panelEl.appendChild(header);
    panelEl.appendChild(bodyWrap);
    panelEl.appendChild(footer);

    // Botón disparador compacto (solo visible <= 900px)
    const triggerBtn = document.createElement('button');
    triggerBtn.type = 'button';
    triggerBtn.className = 'mobile-filter-trigger';
    triggerBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <line x1="4" y1="6" x2="20" y2="6"></line>
        <line x1="7" y1="12" x2="17" y2="12"></line>
        <line x1="10" y1="18" x2="14" y2="18"></line>
      </svg>
      <span>Filtros</span>
      <span class="mobile-filter-trigger-badge is-empty">0</span>`;

    if (insertBeforeEl && insertBeforeEl.parentElement === triggerHostEl) {
      triggerHostEl.insertBefore(triggerBtn, insertBeforeEl);
    } else {
      triggerHostEl.prepend(triggerBtn);
    }

    const badgeEl = triggerBtn.querySelector('.mobile-filter-trigger-badge');
    const applyBtn = footer.querySelector('.mobile-filter-modal-apply');
    const closeBtn = header.querySelector('.mobile-filter-modal-close');
    const clearBtn = header.querySelector('.mobile-filter-modal-clear');

    const placeholder = document.createComment('mobile-filter-drawer-anchor');

    const openDrawer = () => {
      if (panelEl.parentNode && panelEl.parentNode !== document.body) {
        panelEl.parentNode.insertBefore(placeholder, panelEl);
        document.body.appendChild(panelEl);
      }
      panelEl.classList.add('is-mobile-open');
      document.body.style.overflow = 'hidden';
    };
    const closeDrawer = () => {
      panelEl.classList.remove('is-mobile-open');
      document.body.style.overflow = '';
      if (placeholder.parentNode) {
        placeholder.parentNode.insertBefore(panelEl, placeholder);
        placeholder.parentNode.removeChild(placeholder);
      }
    };

    triggerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openDrawer();
    });
    closeBtn.addEventListener('click', closeDrawer);
    applyBtn.addEventListener('click', closeDrawer);
    clearBtn.addEventListener('click', () => {
      if (typeof onClear === 'function') onClear();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panelEl.classList.contains('is-mobile-open')) closeDrawer();
    });

    return {
      update(resultCount, activeCount) {
        if (badgeEl) {
          badgeEl.textContent = String(activeCount || 0);
          badgeEl.classList.toggle('is-empty', !activeCount);
        }
        if (applyBtn) {
          const unit = resultCount === 1 ? (singularLabel || 'resultado') : (pluralLabel || 'resultados');
          applyBtn.textContent = `Ver ${resultCount} ${unit}`;
        }
      }
    };
  }

  // ========================================================================
  // 1. EXPLORAR CURSOS — Buscador, Pills, Checkboxes, Rango de Precio, Orden
  // ========================================================================
  function initCursosFilters(allCursos) {
    const gridContainer = document.querySelector('[data-node-id="32:6523"]');
    if (!gridContainer || !window.CapacitadosData) return;

    const state = {
      query: '',
      pillRubro: 'todos',
      ciudades: new Set(),
      instituciones: new Set(),
      rubros: new Set(),
      modalidades: new Set(),
      turnos: new Set(),
      soloGratuitos: false,
      soloCuotas: false,
      maxPrecio: 45000,
      page: 1,
      sort: 'Más populares',
      academiaParam: ''
    };

    // 1a. Reemplazar el placeholder de búsqueda por un <input> real
    const searchSlot = document.querySelector('[data-node-id="32:6287"]');
    let searchInput = null;
    if (searchSlot) {
      searchSlot.innerHTML = `
        <input
          type="search"
          id="cursos-search-input"
          autocomplete="off"
          placeholder="Buscar por curso, oficio, tecnología o academia (ej: Manufactura, PLC, Python, Cordero)..."
          aria-label="Buscar cursos"
          style="width:100%;border:none;outline:none;background:transparent;font-family:'Plus Jakarta Sans',sans-serif;font-size:15px;color:#141e1b;padding:4px 0;"
        />`;
      searchInput = document.getElementById('cursos-search-input');
      searchInput.addEventListener('input', () => {
        state.query = searchInput.value;
        applyCursosFilters();
      });
    }

    // Evitar que el botón "Explorar" del buscador recargue la página
    const searchBtn = document.querySelector('[data-node-id="32:6290"]');
    if (searchBtn) {
      searchBtn.setAttribute('data-wired', 'true');
      searchBtn.setAttribute('data-interactive', 'true');
      searchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (searchInput) state.query = searchInput.value;
        applyCursosFilters();
        gridContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // 1b. Inyectar slider interactivo de precio máximo en ARANCEL (ARS)
    const arancelBox = document.querySelector('[data-node-id="32:6504"]');
    const maxPriceLabel = document.querySelector('[data-node-id="32:6511"] p');
    let priceRangeEl = null;
    if (arancelBox) {
      const sliderWrap = document.createElement('div');
      sliderWrap.style.cssText = 'width:100%;padding-top:10px;';
      sliderWrap.innerHTML = `
        <input
          type="range"
          id="cursos-price-range"
          min="0"
          max="45000"
          step="1000"
          value="45000"
          aria-label="Precio máximo en ARS"
          style="width:100%;accent-color:#173b32;cursor:pointer;"
        />`;
      arancelBox.appendChild(sliderWrap);
      priceRangeEl = document.getElementById('cursos-price-range');
      priceRangeEl.addEventListener('input', () => {
        state.maxPrecio = Number(priceRangeEl.value);
        if (maxPriceLabel) {
          maxPriceLabel.textContent = state.maxPrecio === 0
            ? 'Gratuito'
            : `$ ${state.maxPrecio.toLocaleString('es-AR')}`;
        }
        applyCursosFilters();
      });
    }

    // 1c. Mapear cada checkbox del sidebar según su data-node-id
    const checkboxMap = {
      // Ciudad / Localidad
      '32:6365': { group: 'ciudades', value: 'Río Grande' },
      '32:6372': { group: 'ciudades', value: 'Ushuaia' },
      '32:6379': { group: 'ciudades', value: 'Tolhuin' },
      '32:6386': { group: 'ciudades', value: '100% Online sincrónico' },
      // Institución
      '32:6398': { group: 'instituciones', value: 'mirgor' },
      '32:6405': { group: 'instituciones', value: 'municipio' },
      '32:6412': { group: 'instituciones', value: 'utn' },
      '32:6419': { group: 'instituciones', value: 'samsung' },
      '32:6426': { group: 'instituciones', value: 'gastronom' },
      '32:6433': { group: 'instituciones', value: 'polo creativo' },
      // Área Temática / Rubro
      '32:6444': { group: 'rubros', value: 'Industria & Manufactura' },
      '32:6448': { group: 'rubros', value: 'Tecnología & Robótica' },
      '32:6452': { group: 'rubros', value: 'Gastronomía Argentina' },
      '32:6456': { group: 'rubros', value: 'Oficios & Electricidad' },
      '32:6460': { group: 'rubros', value: 'Negocios & Emprendimientos' },
      '32:6464': { group: 'rubros', value: 'Diseño, Medios & Turismo' },
      // Modalidad
      '32:6473': { group: 'modalidades', value: 'Presencial' },
      '32:6477': { group: 'modalidades', value: 'Híbrido' },
      '32:6481': { group: 'modalidades', value: 'Workshop' },
      // Turnos / Horarios
      '32:6490': { group: 'turnos', value: 'Vespertino' },
      '32:6494': { group: 'turnos', value: 'Sábados' },
      '32:6498': { group: 'turnos', value: 'Tarde' },
      // Arancel
      '32:6515': { group: 'soloGratuitos' },
      '32:6519': { group: 'soloCuotas' }
    };

    // Actualizar contadores reales del sidebar para Ciudad e Institución
    function updateSidebarCounters() {
      const countNodes = [
        { id: '32:6368', fn: (c) => c.ciudad === 'Río Grande' },
        { id: '32:6376', fn: (c) => c.ciudad === 'Ushuaia' },
        { id: '32:6383', fn: (c) => c.ciudad === 'Tolhuin' },
        { id: '32:6390', fn: (c) => c.ciudad === '100% Online sincrónico' },
        { id: '32:6402', fn: (c) => normalizeText(c.institucion).includes('mirgor') },
        { id: '32:6409', fn: (c) => normalizeText(c.institucion).includes('municipio') || normalizeText(c.institucion).includes('espacio tecnologico') },
        { id: '32:6416', fn: (c) => normalizeText(c.institucion).includes('utn') },
        { id: '32:6423', fn: (c) => normalizeText(c.institucion).includes('samsung') },
        { id: '32:6430', fn: (c) => normalizeText(c.institucion).includes('gastronom') },
        { id: '32:6437', fn: (c) => normalizeText(c.institucion).includes('polo creativo') }
      ];
      countNodes.forEach(({ id, fn }) => {
        const p = document.querySelector(`[data-node-id="${id}"] p`);
        if (p) p.textContent = String(allCursos.filter(fn).length);
      });
    }
    updateSidebarCounters();

    document.querySelectorAll('[data-name="Aside - Left Sidebar Filters"] input.real-checkbox').forEach((cb) => {
      const nid = cb.getAttribute('data-node-id');
      const mapping = checkboxMap[nid];
      if (!mapping) return;

      cb.addEventListener('change', () => {
        const lbl = cb.closest('label');
        if (lbl) lbl.classList.toggle('filter-label-active', cb.checked);

        if (mapping.group === 'soloGratuitos') {
          state.soloGratuitos = cb.checked;
        } else if (mapping.group === 'soloCuotas') {
          state.soloCuotas = cb.checked;
        } else {
          if (cb.checked) state[mapping.group].add(mapping.value);
          else state[mapping.group].delete(mapping.value);
        }

        // Si el usuario tilda/destilda rubros desde el sidebar, sincronizar pills
        if (mapping.group === 'rubros') {
          state.pillRubro = state.rubros.size === 1 ? Array.from(state.rubros)[0] : 'todos';
          syncSectorPillsUI();
        }
        state.academiaParam = '';
        applyCursosFilters();
      });
    });

    // 1d. Horizontal Sector Pills (Todos, Gastronomía, Industria, Tecnología, Oficios, Negocios)
    const pillGroup = document.querySelector('[data-name="Horizontal Sector Pills"]');
    const pillNodeToRubro = {
      '32:6296-todos': 'todos',
      '32:6296': 'Gastronomía Argentina',
      '32:6301': 'Industria & Manufactura',
      '32:6306': 'Tecnología & Robótica',
      '32:6311': 'Oficios & Electricidad',
      '32:6316': 'Negocios & Emprendimientos'
    };

    function syncSectorPillsUI() {
      if (!pillGroup) return;
      Array.from(pillGroup.children).forEach((pill) => {
        const nid = pill.getAttribute('data-node-id') || '';
        const rubro = pillNodeToRubro[nid];
        const isActive = rubro === state.pillRubro;
        pill.style.userSelect = 'none';
        pill.classList.remove('bg-[#173b32]', 'bg-[#e5f0eb]', 'bg-white');
        pill.classList.add(isActive ? 'bg-[#173b32]' : 'bg-[#e5f0eb]');
        pill.querySelectorAll('div, p, span').forEach((el) => {
          el.classList.remove('bg-[#e5f0eb]', 'bg-[#173b32]', 'bg-white');
          if (el.classList.contains('text-white') || el.classList.contains('text-[#414845]')) {
            el.classList.toggle('text-white', isActive);
            el.classList.toggle('text-[#414845]', !isActive);
          }
        });
      });
    }

    if (pillGroup) {
      Array.from(pillGroup.children).forEach((pill) => {
        const nid = pill.getAttribute('data-node-id') || '';
        const rubro = pillNodeToRubro[nid];
        if (!rubro) return;
        pill.setAttribute('data-interactive', 'true');
        pill.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          state.pillRubro = rubro;
          state.academiaParam = '';
          // Sincronizar checkboxes de rubro del sidebar
          state.rubros.clear();
          if (rubro !== 'todos') state.rubros.add(rubro);
          ['32:6444', '32:6448', '32:6452', '32:6456', '32:6460', '32:6464'].forEach((cid) => {
            const cb = document.querySelector(`input.real-checkbox[data-node-id="${cid}"]`);
            if (!cb) return;
            const checked = checkboxMap[cid]?.value === rubro;
            cb.checked = checked;
            const lbl = cb.closest('label');
            if (lbl) lbl.classList.toggle('filter-label-active', checked);
          });
          syncSectorPillsUI();
          applyCursosFilters();
        });
      });
    }

    // 1e. Select de Ordenamiento
    const sortSelect = document.querySelector('select[data-node-id="32:6342"]');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        applyCursosFilters();
      });
    }

    // 1f. Chip activo removible, Breadcrumb y botones "Limpiar filtros" / "Reiniciar"
    const activeChip = document.getElementById('gastronomia-chip');
    const activeChipText = activeChip?.querySelector('p');

    function resetAllCursosFilters() {
      state.query = '';
      state.pillRubro = 'todos';
      state.ciudades.clear();
      state.instituciones.clear();
      state.rubros.clear();
      state.modalidades.clear();
      state.turnos.clear();
      state.soloGratuitos = false;
      state.soloCuotas = false;
      state.maxPrecio = 45000;
      state.sort = 'Más populares';
      state.academiaParam = '';

      if (searchInput) searchInput.value = '';
      if (priceRangeEl) priceRangeEl.value = '45000';
      if (maxPriceLabel) maxPriceLabel.textContent = '$ 45.000';

      document.querySelectorAll('[data-name="Aside - Left Sidebar Filters"] input.real-checkbox').forEach((cb) => {
        cb.checked = false;
        const lbl = cb.closest('label');
        if (lbl) lbl.classList.remove('filter-label-active');
      });

      if (sortSelect) {
        sortSelect.selectedIndex = 0;
        const customBtnSpan = sortSelect.parentElement?.querySelector('.custom-select-trigger span');
        if (customBtnSpan) customBtnSpan.textContent = sortSelect.options[0].textContent;
      }

      syncSectorPillsUI();
      applyCursosFilters();
    }

    if (activeChip) {
      activeChip.setAttribute('data-interactive', 'true');
      activeChip.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        resetAllCursosFilters();
      });
    }

    document.querySelectorAll('[data-node-id="32:6335"], [data-node-id="32:6356"], [data-node-id="32:6267"]').forEach((btn) => {
      btn.setAttribute('data-interactive', 'true');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        resetAllCursosFilters();
      });
    });

    // 1g. Función central de filtrado + ordenamiento + actualización de UI
    function applyCursosFilters(resetPage = true) {
      if (resetPage) state.page = 1;
      const q = normalizeText(state.query);

      let result = allCursos.filter((c) => {
        // Búsqueda libre
        if (q) {
          const haystack = normalizeText(
            `${c.titulo} ${c.institucion} ${c.docente} ${c.rubro} ${c.ciudad} ${c.sede} ${c.modalidad} ${c.descripcion}`
          );
          if (!haystack.includes(q)) return false;
        }

        // Filtro por academia desde URL (?academia=...)
        if (state.academiaParam && c.academiaId !== state.academiaParam) {
          return false;
        }

        // Ciudad
        if (state.ciudades.size > 0 && !state.ciudades.has(c.ciudad)) {
          return false;
        }

        // Institución
        if (state.instituciones.size > 0) {
          const instNorm = normalizeText(c.institucion);
          const matchInst = Array.from(state.instituciones).some((key) => {
            if (key === 'municipio') return instNorm.includes('municipio') || instNorm.includes('espacio tecnologico');
            return instNorm.includes(key);
          });
          if (!matchInst) return false;
        }

        // Rubro (sidebar o pill)
        if (state.rubros.size > 0) {
          if (!state.rubros.has(c.rubro)) return false;
        } else if (state.pillRubro !== 'todos') {
          if (c.rubro !== state.pillRubro) return false;
        }

        // Modalidad
        if (state.modalidades.size > 0) {
          const modMatch = Array.from(state.modalidades).some((m) => {
            if (m === 'Híbrido') return c.modalidad === 'Híbrido' || c.modalidad === 'Semipresencial' || c.modalidad === 'Online Sincrónico';
            return c.modalidad === m;
          });
          if (!modMatch) return false;
        }

        // Turnos / Horarios
        if (state.turnos.size > 0 && !state.turnos.has(c.turno)) {
          return false;
        }

        // Precio máximo
        if (c.precio > state.maxPrecio) return false;

        // Gratuitos / Cuotas
        if (state.soloGratuitos && c.precio !== 0) return false;
        if (state.soloCuotas && c.precio === 0) return false;

        return true;
      });

      // Ordenamiento
      result = [...result];
      if (state.sort === 'Menor precio') {
        result.sort((a, b) => a.precio - b.precio);
      } else if (state.sort === 'Mayor valoración (4.8+)') {
        result.sort((a, b) => b.rating - a.rating || b.resenas - a.resenas);
      } else if (state.sort === 'Próximos a iniciar') {
        result.sort((a, b) => (b.cuposUrgente ? 1 : 0) - (a.cuposUrgente ? 1 : 0) || (b.inscriptos / b.cupoMax) - (a.inscriptos / a.cupoMax));
      } else if (state.sort === 'Gratuitos / Becados') {
        result.sort((a, b) => (a.precio === 0 ? 0 : 1) - (b.precio === 0 ? 0 : 1) || a.precio - b.precio);
      } else {
        // Más populares
        result.sort((a, b) => b.resenas - a.resenas);
      }

      const EXPLORAR_PAGE_SIZE = 6;
      const totalPages = Math.max(1, Math.ceil(result.length / EXPLORAR_PAGE_SIZE));
      if (state.page > totalPages) state.page = 1;
      const startIdx = (state.page - 1) * EXPLORAR_PAGE_SIZE;
      const pageItems = result.slice(startIdx, startIdx + EXPLORAR_PAGE_SIZE);

      window.CapacitadosData.renderCursosGrid(pageItems, gridContainer);

      // Paginación real dinámica en explorar-cursos.html ([data-node-id="32:6976"])
      const pagBar = document.querySelector('[data-node-id="32:6976"]');
      if (pagBar) {
        pagBar.style.display = result.length > 0 ? 'flex' : 'none';
        const prevBtn = pagBar.querySelector('[data-node-id="32:6977"]');
        const nextBtn = pagBar.querySelector('[data-node-id="32:6989"]');
        const numsHost = pagBar.querySelector('[data-node-id="32:6982"] > div');

        if (prevBtn) {
          prevBtn.style.cursor = state.page > 1 ? 'pointer' : 'not-allowed';
          prevBtn.style.opacity = state.page > 1 ? '1' : '0.45';
          prevBtn.onclick = () => {
            if (state.page > 1) {
              state.page -= 1;
              applyCursosFilters(false);
              gridContainer?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          };
        }
        if (nextBtn) {
          nextBtn.style.cursor = state.page < totalPages ? 'pointer' : 'not-allowed';
          nextBtn.style.opacity = state.page < totalPages ? '1' : '0.45';
          nextBtn.onclick = () => {
            if (state.page < totalPages) {
              state.page += 1;
              applyCursosFilters(false);
              gridContainer?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          };
        }
        if (numsHost) {
          numsHost.innerHTML = '';
          for (let p = 1; p <= totalPages; p++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isCurr = p === state.page;
            btn.className = `${
              isCurr ? 'bg-[#173b32] text-white' : 'bg-white text-[#141e1b]'
            } flex items-center justify-center rounded-[9999px] shrink-0 size-[36px] font-bold text-[13px] border-0 cursor-pointer drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]`;
            btn.textContent = String(p);
            btn.addEventListener('click', () => {
              state.page = p;
              applyCursosFilters(false);
              gridContainer?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            numsHost.appendChild(btn);
          }
        }
      }

      // Actualizar contador, breadcrumb y chip activo
      const counterP = document.querySelector('[data-node-id="32:6324"] p');
      const breadcrumbP = document.querySelector('[data-node-id="32:6272"] p');
      const headingP = document.querySelector('[data-node-id="32:6278"] p');
      const plural = result.length === 1 ? 'capacitación encontrada' : 'capacitaciones encontradas';

      if (counterP) {
        const suffix = state.pillRubro !== 'todos' ? ` en ${state.pillRubro}` : ' en Tierra del Fuego';
        counterP.textContent = `${result.length} ${plural}${suffix}`;
      }
      if (breadcrumbP) {
        breadcrumbP.textContent = state.pillRubro !== 'todos' ? state.pillRubro : 'Catálogo General';
      }
      if (headingP) {
        headingP.textContent = state.pillRubro !== 'todos'
          ? `Cursos y Talleres de ${state.pillRubro}`
          : 'Explorar Cursos y Talleres en Tierra del Fuego';
      }
      // Renderizar chips dinámicos para TODOS los filtros activos (agrupados en 32:6322)
      const chipsParent = document.querySelector('[data-node-id="32:6322"]');
      const limpiarWrap = document.querySelector('[data-node-id="32:6335"]');
      if (activeChip) activeChip.style.display = 'none';

      const activeChips = [];
      const uncheckByGroupVal = (group, val) => {
        Object.entries(checkboxMap).forEach(([cid, cfg]) => {
          if (cfg.group === group && (val === undefined || cfg.value === val)) {
            const cb = document.querySelector(`input.real-checkbox[data-node-id="${cid}"]`);
            if (cb) {
              cb.checked = false;
              cb.closest('label')?.classList.remove('filter-label-active');
            }
          }
        });
      };

      if (state.query.trim() !== '') {
        activeChips.push({
          label: `Búsqueda: "${state.query.trim()}"`,
          onRemove: () => {
            state.query = '';
            const inp = document.getElementById('explorar-search-input');
            if (inp) inp.value = '';
            applyCursosFilters();
          }
        });
      }
      if (state.academiaParam) {
        activeChips.push({
          label: `Academia: ${state.academiaParam}`,
          onRemove: () => {
            state.academiaParam = '';
            applyCursosFilters();
          }
        });
      }

      const rubrosShown = new Set();
      if (state.pillRubro !== 'todos') {
        rubrosShown.add(state.pillRubro);
        activeChips.push({
          label: state.pillRubro,
          onRemove: () => {
            const removed = state.pillRubro;
            state.pillRubro = 'todos';
            state.rubros.delete(removed);
            uncheckByGroupVal('rubros', removed);
            syncSectorPillsUI();
            applyCursosFilters();
          }
        });
      }
      state.rubros.forEach((val) => {
        if (rubrosShown.has(val)) return;
        activeChips.push({
          label: val,
          onRemove: () => {
            state.rubros.delete(val);
            uncheckByGroupVal('rubros', val);
            applyCursosFilters();
          }
        });
      });
      state.ciudades.forEach((val) => {
        activeChips.push({
          label: val,
          onRemove: () => {
            state.ciudades.delete(val);
            uncheckByGroupVal('ciudades', val);
            applyCursosFilters();
          }
        });
      });
      state.instituciones.forEach((val) => {
        activeChips.push({
          label: val,
          onRemove: () => {
            state.instituciones.delete(val);
            uncheckByGroupVal('instituciones', val);
            applyCursosFilters();
          }
        });
      });
      state.modalidades.forEach((val) => {
        activeChips.push({
          label: val,
          onRemove: () => {
            state.modalidades.delete(val);
            uncheckByGroupVal('modalidades', val);
            applyCursosFilters();
          }
        });
      });
      state.turnos.forEach((val) => {
        activeChips.push({
          label: `Turno ${val}`,
          onRemove: () => {
            state.turnos.delete(val);
            uncheckByGroupVal('turnos', val);
            applyCursosFilters();
          }
        });
      });
      if (state.soloGratuitos) {
        activeChips.push({
          label: 'Gratuitos / Becados',
          onRemove: () => {
            state.soloGratuitos = false;
            uncheckByGroupVal('soloGratuitos');
            applyCursosFilters();
          }
        });
      }
      if (state.soloCuotas) {
        activeChips.push({
          label: 'Con cuotas',
          onRemove: () => {
            state.soloCuotas = false;
            uncheckByGroupVal('soloCuotas');
            applyCursosFilters();
          }
        });
      }
      if (state.maxPrecio < 45000) {
        activeChips.push({
          label: `Hasta $${state.maxPrecio.toLocaleString('es-AR')}`,
          onRemove: () => {
            state.maxPrecio = 45000;
            const slider = document.getElementById('explorar-precio-slider');
            const labelEl = document.getElementById('explorar-precio-val');
            if (slider) slider.value = '45000';
            if (labelEl) labelEl.textContent = '$45.000+';
            applyCursosFilters();
          }
        });
      }

      if (chipsParent) {
        let dynHost = document.getElementById('explorar-active-chips');
        if (!dynHost) {
          dynHost = document.createElement('div');
          dynHost.id = 'explorar-active-chips';
          dynHost.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;';
          if (limpiarWrap && limpiarWrap.parentElement === chipsParent) {
            chipsParent.insertBefore(dynHost, limpiarWrap);
          } else {
            chipsParent.appendChild(dynHost);
          }
        }
        dynHost.innerHTML = '';
        dynHost.style.display = activeChips.length ? 'flex' : 'none';
        activeChips.forEach((chip) => {
          const pill = document.createElement('span');
          pill.style.cssText =
            "display:inline-flex;align-items:center;gap:6px;background:#d9e6dc;color:#00251d;padding:4px 10px 4px 12px;border-radius:9999px;font-family:'Plus Jakarta Sans',sans-serif;font-size:12.5px;font-weight:600;line-height:1.3;max-width:100%;";
          const txt = document.createElement('span');
          txt.textContent = chip.label;
          const xBtn = document.createElement('button');
          xBtn.type = 'button';
          xBtn.setAttribute('aria-label', `Quitar filtro ${chip.label}`);
          xBtn.style.cssText =
            'display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;padding:0;border:none;border-radius:9999px;background:rgba(0,37,29,0.1);color:#00251d;font-size:13px;font-weight:700;line-height:1;cursor:pointer;flex-shrink:0;';
          xBtn.textContent = '×';
          xBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            chip.onRemove();
          });
          pill.appendChild(txt);
          pill.appendChild(xBtn);
          dynHost.appendChild(pill);
        });
      }
      if (limpiarWrap) {
        limpiarWrap.style.display = activeChips.length ? 'flex' : 'none';
      }

      const activeFilterCount = activeChips.length;
      explorarMobileDrawer.update(result.length, activeFilterCount);
    }

    const explorarSortWrap = document.querySelector('[data-node-id="32:6321"]');
    if (explorarSortWrap) explorarSortWrap.classList.add('mobile-filter-toolbar');
    const explorarMobileDrawer = setupMobileFilterDrawer({
      panelEl: document.querySelector('[data-node-id="32:6349"]'),
      triggerHostEl: explorarSortWrap,
      insertBeforeEl: explorarSortWrap?.querySelector('[data-node-id="32:6339"]') || null,
      onClear: resetAllCursosFilters,
      singularLabel: 'resultado',
      pluralLabel: 'resultados'
    });

    // Leer parámetros iniciales de URL (?filtro=, ?academia=, ?q=)
    const params = new URLSearchParams(window.location.search);
    const filtroUrl = normalizeText(params.get('filtro') || '');
    const academiaUrl = params.get('academia') || '';
    const queryUrl = params.get('q') || '';

    const urlRubroMap = [
      { keys: ['gastronom'], rubro: 'Gastronomía Argentina', cbId: '32:6452' },
      { keys: ['industria', 'manufactura'], rubro: 'Industria & Manufactura', cbId: '32:6444' },
      { keys: ['tecnolog', 'robotica', 'datos'], rubro: 'Tecnología & Robótica', cbId: '32:6448' },
      { keys: ['oficio', 'electricidad', 'construccion'], rubro: 'Oficios & Electricidad', cbId: '32:6456' },
      { keys: ['negocio', 'emprendim', 'pyme'], rubro: 'Negocios & Emprendimientos', cbId: '32:6460' },
      { keys: ['diseno', 'artes', 'multimedia'], rubro: 'Diseño, Medios & Turismo', cbId: '32:6464' }
    ];

    if (filtroUrl) {
      const matched = urlRubroMap.find((m) => m.keys.some((k) => filtroUrl.includes(k)));
      if (matched) {
        state.pillRubro = matched.rubro;
        state.rubros.add(matched.rubro);
        const cb = document.querySelector(`input.real-checkbox[data-node-id="${matched.cbId}"]`);
        if (cb) {
          cb.checked = true;
          cb.closest('label')?.classList.add('filter-label-active');
        }
      }
    }
    if (academiaUrl) state.academiaParam = academiaUrl;
    if (queryUrl && searchInput) {
      searchInput.value = queryUrl;
      state.query = queryUrl;
    }

    syncSectorPillsUI();
    applyCursosFilters();
  }

  // ========================================================================
  // 2. ACADEMIAS — Buscador, Filtro por Ubicación y Filtro por Rubro
  // ========================================================================
  function initAcademiasFilters(allAcademias) {
    const acadGrid = document.querySelector('[data-node-id="32:7149"]');
    if (!acadGrid || !window.CapacitadosData) return;

    const state = {
      query: '',
      ubicacion: 'todas',
      rubro: 'todos'
    };

    // 2a. Buscador real en academias.html
    const searchSlot = document.querySelector('[data-node-id="32:7092"]');
    let searchInput = null;
    if (searchSlot) {
      searchSlot.innerHTML = `
        <input
          type="search"
          id="academias-search-input"
          autocomplete="off"
          placeholder="Buscar por nombre de academia, empresa, sede o especialidad técnica..."
          aria-label="Buscar academias"
          style="width:100%;border:none;outline:none;background:transparent;font-family:'Plus Jakarta Sans',sans-serif;font-size:15px;color:#141e1b;padding:2px 0;"
        />`;
      searchInput = document.getElementById('academias-search-input');
      searchInput.addEventListener('input', () => {
        state.query = searchInput.value;
        applyAcademiasFilters();
      });
    }

    // Evitar redirección del botón "Explorar" del buscador de academias
    const searchBtn = document.querySelector('[data-node-id="32:7095"]');
    if (searchBtn) {
      searchBtn.setAttribute('data-wired', 'true');
      searchBtn.setAttribute('data-interactive', 'true');
      searchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (searchInput) state.query = searchInput.value;
        applyAcademiasFilters();
        acadGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // 2b. Pills de Ubicación ([data-node-id="32:7106"])
    const ubicacionGroup = document.querySelector('[data-node-id="32:7106"]');
    const ubicacionMap = {
      '32:7107': 'todas',
      '32:7109': 'Río Grande',
      '32:7113': 'Ushuaia',
      '32:7117': 'Tolhuin',
      '32:7121': '100% Online Fueguino'
    };

    // Actualizar contadores reales en las pills de ubicación
    if (ubicacionGroup) {
      Object.entries(ubicacionMap).forEach(([nid, val]) => {
        const p = document.querySelector(`[data-node-id="${nid}"] p`);
        if (!p) return;
        const count = val === 'todas'
          ? allAcademias.length
          : allAcademias.filter((a) => (a.sedes || [a.ciudad]).includes(val)).length;
        const base = val === 'todas' ? 'Todas las sedes' : val;
        p.textContent = `${base} (${count})`;
      });

      Array.from(ubicacionGroup.children).forEach((pill) => {
        const nid = pill.getAttribute('data-node-id') || '';
        const val = ubicacionMap[nid];
        if (!val) return;
        pill.setAttribute('data-interactive', 'true');
        pill.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          state.ubicacion = val;
          syncPillGroup(ubicacionGroup, pill, 'bg-[#dfebe6]', 'text-[#141e1b]');
          applyAcademiasFilters();
        });
      });
    }

    // 2c. Pills de Categoría Temática Rápida ([data-node-id="32:7125"])
    const rubroGroup = document.querySelector('[data-node-id="32:7125"]');
    const rubroMap = {
      '32:7126': 'todos',
      '32:7128': 'Industria & Manufactura',
      '32:7132': 'Tecnología & Robótica',
      '32:7136': 'Oficios & Electricidad',
      '32:7140': 'Gastronomía Austral',
      '32:7144': 'Negocios & Emprendimientos'
    };

    if (rubroGroup) {
      Array.from(rubroGroup.children).forEach((pill) => {
        const nid = pill.getAttribute('data-node-id') || '';
        const val = rubroMap[nid];
        if (!val) return;
        pill.setAttribute('data-interactive', 'true');
        pill.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          state.rubro = val;
          syncPillGroup(rubroGroup, pill, 'bg-white', 'text-[#414845]');
          applyAcademiasFilters();
        });
      });
    }

    function syncPillGroup(group, activePill, inactiveBg, inactiveText) {
      Array.from(group.children).forEach((p) => {
        const isActive = p === activePill;
        p.classList.remove('bg-[#173b32]', 'bg-[#dfebe6]', 'bg-white');
        p.classList.add(isActive ? 'bg-[#173b32]' : inactiveBg);
        p.querySelectorAll('div').forEach((d) => {
          if (d.children.length === 1 && d.firstElementChild?.tagName === 'P') {
            d.classList.remove('text-white', 'text-[#141e1b]', 'text-[#414845]');
            d.classList.add(isActive ? 'text-white' : inactiveText);
          }
        });
      });
    }

    function applyAcademiasFilters() {
      const q = normalizeText(state.query);
      const filtered = allAcademias.filter((a) => {
        if (q) {
          const badgesTxt = (a.badges || []).map((b) => b.texto).join(' ');
          const espTxt = (a.especialidades || []).join(' ');
          const haystack = normalizeText(
            `${a.nombre} ${a.subtitulo} ${a.ubicacion} ${a.ciudad} ${a.descripcion} ${badgesTxt} ${espTxt}`
          );
          if (!haystack.includes(q)) return false;
        }
        if (state.ubicacion !== 'todas') {
          const sedes = a.sedes || [a.ciudad];
          if (!sedes.includes(state.ubicacion)) return false;
        }
        if (state.rubro !== 'todos') {
          const rubros = a.rubros || [];
          if (!rubros.includes(state.rubro)) return false;
        }
        return true;
      });

      window.CapacitadosData.renderAcademiasGrid(filtered, acadGrid);

      const counterP = document.querySelector('[data-node-id="32:7105"] p');
      if (counterP) {
        const label = filtered.length === 1 ? 'institución encontrada' : 'instituciones encontradas';
        counterP.textContent = `Mostrando ${filtered.length} de ${allAcademias.length} ${label}`;
      }

      const activeCount =
        (state.ubicacion !== 'todas' ? 1 : 0) +
        (state.rubro !== 'todos' ? 1 : 0);
      acadMobileDrawer.update(filtered.length, activeCount);
    }

    // Modal de filtros móvil para Academias (envuelve localidad + categorías solo en <= 900px)
    let acadMobileDrawer = { update: () => {} };
    const acadLocBox = document.querySelector('[data-node-id="32:7100"]');
    const acadRubroBox = document.querySelector('[data-node-id="32:7125"]');
    if (acadLocBox && acadRubroBox && acadLocBox.parentElement) {
      const parentRail = acadLocBox.parentElement;
      const toolbarRow = document.createElement('div');
      toolbarRow.className = 'mobile-filter-toolbar';
      parentRail.insertBefore(toolbarRow, acadLocBox);

      const panelWrap = document.createElement('div');
      panelWrap.className = 'w-full flex flex-col gap-[12px]';
      parentRail.insertBefore(panelWrap, acadLocBox);
      panelWrap.appendChild(acadLocBox);
      panelWrap.appendChild(acadRubroBox);

      acadMobileDrawer = setupMobileFilterDrawer({
        panelEl: panelWrap,
        triggerHostEl: toolbarRow,
        onClear: () => {
          state.ubicacion = 'todas';
          state.rubro = 'todos';
          if (ubicacionGroup?.firstElementChild) {
            syncPillGroup(ubicacionGroup, ubicacionGroup.firstElementChild, 'bg-[#dfebe6]', 'text-[#141e1b]');
          }
          if (rubroGroup?.firstElementChild) {
            syncPillGroup(rubroGroup, rubroGroup.firstElementChild, 'bg-white', 'text-[#414845]');
          }
          applyAcademiasFilters();
        },
        singularLabel: 'institución',
        pluralLabel: 'instituciones'
      });
    }

    applyAcademiasFilters();
  }

  // ========================================================================
  // 3. INICIO (index.html) — Buscador, Categorías Ocultables y Explorador Real
  // ========================================================================
  function inferCursoNivel(curso) {
    const t = normalizeText(`${curso.titulo} ${curso.descripcion}`);
    if (t.includes('plc') || t.includes('inteligencia artificial') || t.includes('full stack') || t.includes('cocteleria')) {
      return 'avanzado';
    }
    if (t.includes('introduccion') || t.includes('iniciacion') || t.includes('taller de panificacion') || t.includes('manipulacion')) {
      return 'inicial';
    }
    return 'intermedio';
  }

  function inferCursoDuracionBucket(curso) {
    const d = normalizeText(curso.duracion || '');
    if (d.includes('jornada') || d.includes('12 horas') || d.includes('1 sem') || d.includes('2 sem')) return '1-2sem';
    if (d.includes('3 sem') || d.includes('4 sem') || d.includes('3 sab')) return '3-4sem';
    return '1-3meses';
  }

  function mapHomeCategoryToRubro(val) {
    const n = normalizeText(val);
    if (!n || n.includes('todas')) return 'todos';
    if (n.includes('industria')) return 'Industria & Manufactura';
    if (n.includes('tecnolog') || n.includes('robot')) return 'Tecnología & Robótica';
    if (n.includes('oficio') || n.includes('electric')) return 'Oficios & Electricidad';
    if (n.includes('gastronom')) return 'Gastronomía Argentina';
    if (n.includes('negocio') || n.includes('pyme')) return 'Negocios & Emprendimientos';
    if (n.includes('diseno') || n.includes('artes')) return 'Diseño, Medios & Turismo';
    return 'todos';
  }

  function initHomePage(allCursos) {
    const homeGrid = document.querySelector('[data-node-id="32:5636"]');
    const explorerSection = document.querySelector('[data-node-id="32:5540"]');
    const mainLayout = document.querySelector('[data-node-id="32:5557"]');
    if (mainLayout) mainLayout.style.gridTemplateRows = 'auto';

    // 3a. Categorías Destacadas: Enlaces consistentes a explorar-cursos.html?filtro=... + Botón Ocultar/Mostrar
    const catSection = document.querySelector('[data-node-id="32:5451"]');
    const catHeader = document.querySelector('[data-node-id="32:5453"]');
    const catGrid = document.querySelector('[data-node-id="32:5461"]');

    if (catGrid) {
      const cardSlugRules = [
        { match: 'industria', slug: 'industria', rubro: 'Industria & Manufactura' },
        { match: 'tecnolog', slug: 'tecnologia', rubro: 'Tecnología & Robótica' },
        { match: 'oficio', slug: 'oficios', rubro: 'Oficios & Electricidad' },
        { match: 'gastronom', slug: 'gastronomia', rubro: 'Gastronomía Argentina' },
        { match: 'negocio', slug: 'negocios', rubro: 'Negocios & Emprendimientos' },
        { match: 'diseno', slug: 'diseno', rubro: 'Diseño, Medios & Turismo' }
      ];

      Array.from(catGrid.children).forEach((card) => {
        const txt = normalizeText(cleanText(card));
        const rule = cardSlugRules.find((r) => txt.includes(r.match));
        const href = rule ? `pages/explorar-cursos.html?filtro=${rule.slug}` : 'pages/explorar-cursos.html';
        let count = 1;
        if (rule) {
          count = allCursos.filter((c) => c.rubro === rule.rubro).length;
          const countP = Array.from(card.querySelectorAll('p')).find((p) => /\+?\d+\s*cursos/i.test(p.textContent || ''));
          if (countP) {
            countP.textContent =
              count > 0 ? `${count} ${count === 1 ? 'curso activo' : 'cursos activos'}` : 'Próxima apertura · Marzo 2027';
          }
        }
        card.setAttribute('data-wired', 'true');
        if (count === 0) {
          card.removeAttribute('data-interactive');
          card.setAttribute('aria-disabled', 'true');
          card.style.cursor = 'default';
          card.style.opacity = '0.88';
          const arrowWrap = card.lastElementChild;
          if (arrowWrap && arrowWrap !== card.firstElementChild) {
            arrowWrap.style.visibility = 'hidden';
          }
          card.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
          });
          return;
        }
        card.setAttribute('data-interactive', 'true');
        card.style.cursor = 'pointer';
        card.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.location.href = href;
        });
      });
    }

    if (catHeader && catGrid && !document.getElementById('toggle-featured-categories')) {
      const actionsWrap = document.createElement('div');
      actionsWrap.style.cssText = 'display:flex;align-items:center;gap:14px;flex-wrap:wrap;';

      const existingLink = catHeader.querySelector('[data-node-id="32:5457"]');
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'toggle-featured-categories';
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.style.cssText = [
        'display:inline-flex',
        'align-items:center',
        'gap:6px',
        'padding:8px 16px',
        'border-radius:9999px',
        'border:1px solid rgba(23,59,50,0.2)',
        'background:#ffffff',
        'color:#173b32',
        "font-family:'Plus Jakarta Sans',sans-serif",
        'font-size:13px',
        'font-weight:700',
        'cursor:pointer',
        'transition:all 0.2s ease'
      ].join(';');
      toggleBtn.innerHTML = '<span>Ocultar categorías</span><span aria-hidden="true">▲</span>';

      let isCollapsed = false;
      const syncCatVisibility = () => {
        catGrid.classList.toggle('is-cat-collapsed', isCollapsed);
        catGrid.style.display = isCollapsed ? 'none' : '';
        toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
        toggleBtn.innerHTML = isCollapsed
          ? '<span>Mostrar categorías</span><span aria-hidden="true">▼</span>'
          : '<span>Ocultar categorías</span><span aria-hidden="true">▲</span>';
        if (catSection) {
          catSection.style.paddingTop = isCollapsed ? '20px' : '';
          catSection.style.paddingBottom = isCollapsed ? '20px' : '';
        }
      };

      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        isCollapsed = !isCollapsed;
        syncCatVisibility();
      });

      if (existingLink) {
        catHeader.insertBefore(actionsWrap, existingLink);
        actionsWrap.appendChild(toggleBtn);
        actionsWrap.appendChild(existingLink);
      } else {
        actionsWrap.appendChild(toggleBtn);
        catHeader.appendChild(actionsWrap);
      }
    }

    if (!homeGrid || !window.CapacitadosData) return;

    const state = {
      query: '',
      rubro: 'todos',
      modalidades: new Set(),
      duraciones: new Set(),
      niveles: new Set(),
      maxPrecio: 45000,
      page: 1,
      sort: 'Más populares'
    };

    // 3b. Omnisearch Bar real en Inicio + Subpantalla desplegable de resultados
    const searchSlot = document.querySelector('[data-node-id="32:5378"]');
    const shadowOverlay = document.querySelector('[data-node-id="32:5374"]');
    const searchDropdown = document.getElementById('home-search-dropdown');
    const omnisearchWrap = document.querySelector('[data-node-id="32:5372"]');
    if (shadowOverlay) shadowOverlay.style.pointerEvents = 'none';

    function renderHomeSearchDropdown(matches, forceOpen) {
      if (!searchDropdown) return;
      const rawQuery = (state.query || '').trim();
      const hasRubro = state.rubro !== 'todos';

      if (!rawQuery && !forceOpen) {
        searchDropdown.style.display = 'none';
        return;
      }

      const labelContext = rawQuery
        ? `Resultados para <strong>"${rawQuery.replace(/</g, '&lt;')}"</strong>${hasRubro ? ` en <strong>${state.rubro}</strong>` : ''}`
        : `Cursos en <strong>${hasRubro ? state.rubro : 'Todas las Categorías'}</strong>`;

      const itemsHtml = matches.length
        ? matches
            .slice(0, 8)
            .map(
              (c) => `
                <a class="home-search-result-item" href="pages/detalle-curso.html?id=${encodeURIComponent(c.id)}" data-home-result-id="${c.id}">
                  <img class="home-search-result-thumb" src="${c.imagen}" alt="${c.titulo.replace(/"/g, '&quot;')}">
                  <div class="home-search-result-info">
                    <div class="home-search-result-meta">${c.institucion} · ${c.badgeModalidad}</div>
                    <div class="home-search-result-title">${c.titulo}</div>
                    <div class="home-search-result-sub">${c.ciudad} · ${c.horario}</div>
                  </div>
                  <div class="home-search-result-price">${c.precioTexto}</div>
                </a>`
            )
            .join('')
        : `<div style="padding:24px 18px;text-align:center;color:#556159;font-size:14px;">No encontramos cursos que coincidan con tu búsqueda. Probá con otro término como <strong>Python</strong>, <strong>PLC</strong>, <strong>Cordero</strong> o <strong>Electricidad</strong>.</div>`;

      const exploreParams = new URLSearchParams();
      if (rawQuery) exploreParams.set('q', rawQuery);
      if (hasRubro) exploreParams.set('filtro', state.rubro);
      const exploreUrl = `pages/explorar-cursos.html${exploreParams.toString() ? '?' + exploreParams.toString() : ''}`;

      searchDropdown.innerHTML = `
        <div class="home-search-dropdown-header">
          <span>${labelContext} (${matches.length} ${matches.length === 1 ? 'resultado' : 'resultados'})</span>
          <button type="button" class="home-search-dropdown-close" aria-label="Cerrar resultados de búsqueda">×</button>
        </div>
        <div class="home-search-dropdown-list">${itemsHtml}</div>
        <div class="home-search-dropdown-footer">
          <span style="font-size:12px;color:#556159;">Hacé clic en un curso para ver su temario completo</span>
          <a href="${exploreUrl}">Ver todos en Explorar Cursos →</a>
        </div>`;

      searchDropdown.style.display = 'block';

      searchDropdown.querySelector('.home-search-dropdown-close')?.addEventListener('click', (e) => {
        e.stopPropagation();
        searchDropdown.style.display = 'none';
      });

      searchDropdown.querySelectorAll('[data-home-result-id]').forEach((link) => {
        link.addEventListener('click', () => {
          const cid = link.getAttribute('data-home-result-id');
          const found = allCursos.find((c) => c.id === cid);
          if (found && window.CapacitadosData) window.CapacitadosData.selectCourseForNavigation(found);
        });
      });
    }

    function getQuickMatches() {
      const q = normalizeText(state.query);
      return allCursos.filter((c) => {
        if (state.rubro !== 'todos' && c.rubro !== state.rubro) return false;
        if (!q) return true;
        const hay = normalizeText(`${c.titulo} ${c.institucion} ${c.docente} ${c.rubro} ${c.ciudad} ${c.sede} ${c.modalidad} ${c.descripcion}`);
        return hay.includes(q);
      });
    }

    let homeSearchInput = null;
    if (searchSlot) {
      searchSlot.innerHTML = `
        <input
          type="search"
          id="home-search-input"
          autocomplete="off"
          placeholder="¿Qué te gustaría aprender? (Procesos industriales, Python, gastronomía, oficios...)"
          aria-label="Buscar cursos en Tierra del Fuego"
          style="width:100%;border:none;outline:none;background:transparent;font-family:'Plus Jakarta Sans',sans-serif;font-size:15px;color:#141e1b;padding:2px 0;"
        />`;
      homeSearchInput = document.getElementById('home-search-input');
      homeSearchInput.addEventListener('input', () => {
        state.query = homeSearchInput.value;
        applyHomeFilters();
        renderHomeSearchDropdown(getQuickMatches(), false);
      });
      homeSearchInput.addEventListener('focus', () => {
        if ((homeSearchInput.value || '').trim()) {
          renderHomeSearchDropdown(getQuickMatches(), false);
        }
      });
      homeSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyHomeFilters();
          renderHomeSearchDropdown(getQuickMatches(), true);
        } else if (e.key === 'Escape' && searchDropdown) {
          searchDropdown.style.display = 'none';
        }
      });
    }

    const homeCatSelect = document.querySelector('select[data-node-id="32:5385"]');
    if (homeCatSelect) {
      homeCatSelect.addEventListener('change', () => {
        state.rubro = mapHomeCategoryToRubro(homeCatSelect.value);
        applyHomeFilters();
        if ((state.query || '').trim() || state.rubro !== 'todos') {
          renderHomeSearchDropdown(getQuickMatches(), true);
        }
      });
    }

    const searchBtn = document.querySelector('[data-node-id="32:5388"]');
    if (searchBtn) {
      searchBtn.setAttribute('data-wired', 'true');
      searchBtn.setAttribute('data-interactive', 'true');
      searchBtn.style.cursor = 'pointer';
      searchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (homeSearchInput) state.query = homeSearchInput.value;
        if (homeCatSelect) state.rubro = mapHomeCategoryToRubro(homeCatSelect.value);
        applyHomeFilters();
        renderHomeSearchDropdown(getQuickMatches(), true);
      });
    }

    document.addEventListener('click', (e) => {
      if (searchDropdown && omnisearchWrap && !omnisearchWrap.contains(e.target)) {
        searchDropdown.style.display = 'none';
      }
    });

    // 3c. Checkboxes del Explorador de Inicio
    const homeCheckboxMap = {
      '32:5572': { group: 'modalidadTodos' },
      '32:5576': { group: 'modalidades', value: 'online' },
      '32:5581': { group: 'modalidades', value: 'presencial' },
      '32:5585': { group: 'modalidades', value: 'hibrido' },
      '32:5593': { group: 'duraciones', value: '1-2sem' },
      '32:5597': { group: 'duraciones', value: '3-4sem' },
      '32:5601': { group: 'duraciones', value: '1-3meses' },
      '32:5609': { group: 'niveles', value: 'inicial' },
      '32:5614': { group: 'niveles', value: 'intermedio' },
      '32:5618': { group: 'niveles', value: 'avanzado' }
    };

    const todosModalidadCb = document.querySelector('input.real-checkbox[data-node-id="32:5572"]');

    document.querySelectorAll('[data-node-id="32:5558"] input.real-checkbox').forEach((cb) => {
      const nid = cb.getAttribute('data-node-id');
      const map = homeCheckboxMap[nid];
      if (!map) return;

      cb.addEventListener('change', () => {
        const lbl = cb.closest('label');
        if (lbl) lbl.classList.toggle('filter-label-active', cb.checked);

        if (map.group === 'modalidadTodos') {
          if (cb.checked) {
            state.modalidades.clear();
            ['32:5576', '32:5581', '32:5585'].forEach((id) => {
              const other = document.querySelector(`input.real-checkbox[data-node-id="${id}"]`);
              if (other) {
                other.checked = false;
                other.closest('label')?.classList.remove('filter-label-active');
              }
            });
          }
        } else {
          if (map.group === 'modalidades' && cb.checked && todosModalidadCb) {
            todosModalidadCb.checked = false;
            todosModalidadCb.closest('label')?.classList.remove('filter-label-active');
          }
          if (cb.checked) state[map.group].add(map.value);
          else state[map.group].delete(map.value);
        }
        applyHomeFilters();
      });
    });

    // Slider de presupuesto
    const priceSlider = document.querySelector('input.real-range[data-node-id="32:5627"]');
    const priceLabel = document.querySelector('[data-node-id="32:5625"] p');
    if (priceSlider) {
      state.maxPrecio = Number(priceSlider.value || 45000);
      priceSlider.addEventListener('input', () => {
        state.maxPrecio = Number(priceSlider.value || 0);
        if (priceLabel) {
          priceLabel.textContent = state.maxPrecio === 0 ? 'Gratuito' : `Hasta $${state.maxPrecio.toLocaleString('es-AR')} ARS`;
        }
        applyHomeFilters();
      });
    }

    // Ordenamiento
    const sortSelect = document.querySelector('select[data-node-id="32:5554"]');
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        applyHomeFilters();
      });
    }

    // Botón Limpiar filtros del sidebar de inicio
    const resetBtn = document.querySelector('[data-node-id="32:5565"]');
    if (resetBtn) {
      resetBtn.setAttribute('data-wired', 'true');
      resetBtn.setAttribute('data-interactive', 'true');
      resetBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        state.query = '';
        state.rubro = 'todos';
        state.modalidades.clear();
        state.duraciones.clear();
        state.niveles.clear();
        state.maxPrecio = 80000;
        state.sort = 'Más populares';

        if (homeSearchInput) homeSearchInput.value = '';
        if (homeCatSelect) homeCatSelect.selectedIndex = 0;
        if (priceSlider) priceSlider.value = '80000';
        if (priceLabel) priceLabel.textContent = '$0 - $80.000+';
        if (sortSelect) {
          sortSelect.selectedIndex = 0;
          const trig = sortSelect.parentElement?.querySelector('.custom-select-trigger span');
          if (trig) trig.textContent = sortSelect.options[0].textContent;
        }
        document.querySelectorAll('[data-node-id="32:5558"] input.real-checkbox').forEach((cb) => {
          cb.checked = false;
          cb.closest('label')?.classList.remove('filter-label-active');
        });
        applyHomeFilters();
      });
    }

    function applyHomeFilters(resetPage = true) {
      if (resetPage) state.page = 1;
      const q = normalizeText(state.query);
      let result = allCursos.filter((c) => {
        if (q) {
          const hay = normalizeText(`${c.titulo} ${c.institucion} ${c.docente} ${c.rubro} ${c.ciudad} ${c.sede} ${c.modalidad} ${c.descripcion}`);
          if (!hay.includes(q)) return false;
        }
        if (state.rubro !== 'todos' && c.rubro !== state.rubro) return false;
        if (state.modalidades.size > 0) {
          const m = normalizeText(c.modalidad);
          const ok = Array.from(state.modalidades).some((sel) => {
            if (sel === 'online') return m.includes('online');
            if (sel === 'presencial') return m === 'presencial' || m === 'workshop';
            if (sel === 'hibrido') return m.includes('hibrid') || m.includes('semipresencial');
            return false;
          });
          if (!ok) return false;
        }
        if (state.duraciones.size > 0 && !state.duraciones.has(inferCursoDuracionBucket(c))) return false;
        if (state.niveles.size > 0 && !state.niveles.has(inferCursoNivel(c))) return false;
        if (c.precio > state.maxPrecio) return false;
        return true;
      });

      result = [...result];
      if (state.sort === 'Menor precio') result.sort((a, b) => a.precio - b.precio);
      else if (state.sort === 'Mayor valoración (4.8+)') result.sort((a, b) => b.rating - a.rating || b.resenas - a.resenas);
      else if (state.sort === 'Próximos a iniciar') result.sort((a, b) => (b.cuposUrgente ? 1 : 0) - (a.cuposUrgente ? 1 : 0));
      else if (state.sort === 'Gratuitos / Becados') result.sort((a, b) => (a.precio === 0 ? 0 : 1) - (b.precio === 0 ? 0 : 1));
      else result.sort((a, b) => b.resenas - a.resenas);

      const HOME_PAGE_SIZE = 6;
      const totalMatched = result.length;
      const totalPages = Math.max(1, Math.ceil(totalMatched / HOME_PAGE_SIZE));
      if (state.page > totalPages) state.page = 1;
      const startIdx = (state.page - 1) * HOME_PAGE_SIZE;
      const toRender = result.slice(startIdx, startIdx + HOME_PAGE_SIZE);

      const hasActiveFilter = q || state.rubro !== 'todos' || state.modalidades.size > 0 || state.duraciones.size > 0 || state.niveles.size > 0 || state.maxPrecio < 45000;
      window.CapacitadosData.renderCursosGrid(toRender, homeGrid);

      const subtitleP = document.querySelector('[data-node-id="32:5550"] p');
      if (subtitleP) {
        subtitleP.textContent = hasActiveFilter
          ? `Mostrando ${toRender.length} de ${totalMatched} ${totalMatched === 1 ? 'curso encontrado' : 'cursos encontrados'} con los filtros aplicados.`
          : `Mostrando ${toRender.length} de ${allCursos.length} capacitaciones activas. Filtrá por modalidad, carga horaria o presupuesto.`;
      }

      // Actualizar contador real y paginación dinámica (1, 2, 3...) en index.html
      const pagCounterP = document.querySelector('[data-node-id="32:5947"] p');
      if (pagCounterP) {
        if (totalMatched === 0) {
          pagCounterP.textContent = 'Mostrando 0 cursos con los filtros aplicados';
        } else {
          const fromNum = startIdx + 1;
          const toNum = startIdx + toRender.length;
          const rangeTxt = state.page === 1 ? `${toRender.length}` : `${fromNum}–${toNum}`;
          pagCounterP.textContent = hasActiveFilter
            ? `Mostrando ${rangeTxt} de ${totalMatched} ${totalMatched === 1 ? 'curso' : 'cursos'} con los filtros aplicados`
            : `Mostrando ${rangeTxt} de ${totalMatched} cursos disponibles`;
        }
      }

      const pagBtnsHost = document.querySelector('[data-node-id="32:5948"]');
      if (pagBtnsHost) {
        pagBtnsHost.innerHTML = '';
        if (totalMatched > 0) {
          const makeNavBtn = (label, disabled, onClick) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.disabled = disabled;
            btn.className = 'bg-[#e5f0eb] flex items-center justify-center rounded-[9999px] shrink-0 size-[40px] border-0 font-bold text-[15px] text-[#141e1b]';
            btn.style.cursor = disabled ? 'not-allowed' : 'pointer';
            btn.style.opacity = disabled ? '0.45' : '1';
            btn.setAttribute('aria-label', label === '‹' ? 'Página anterior' : 'Página siguiente');
            btn.textContent = label;
            btn.addEventListener('click', onClick);
            return btn;
          };

          pagBtnsHost.appendChild(
            makeNavBtn('‹', state.page <= 1, () => {
              if (state.page > 1) {
                state.page -= 1;
                applyHomeFilters(false);
                homeGrid?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            })
          );

          for (let p = 1; p <= totalPages; p++) {
            const isCurr = p === state.page;
            const pBtn = document.createElement('button');
            pBtn.type = 'button';
            pBtn.className = `${
              isCurr ? 'bg-[#173b32] text-white' : 'bg-[#e5f0eb] text-[#141e1b]'
            } flex items-center justify-center rounded-[9999px] shrink-0 size-[40px] border-0 font-bold text-[13px] cursor-pointer`;
            pBtn.textContent = String(p);
            pBtn.addEventListener('click', () => {
              state.page = p;
              applyHomeFilters(false);
              homeGrid?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            pagBtnsHost.appendChild(pBtn);
          }

          pagBtnsHost.appendChild(
            makeNavBtn('›', state.page >= totalPages, () => {
              if (state.page < totalPages) {
                state.page += 1;
                applyHomeFilters(false);
                homeGrid?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            })
          );
        }
      }

      const activeCount =
        (state.rubro !== 'todos' ? 1 : 0) +
        state.modalidades.size +
        state.duraciones.size +
        state.niveles.size +
        (state.maxPrecio < 45000 ? 1 : 0);
      homeMobileDrawer.update(totalMatched, activeCount);
    }

    // Modal de filtros móvil para Inicio (<= 900px — PC queda 100% intacto)
    let homeMobileDrawer = { update: () => {} };
    const homeSortBox = document.querySelector('[data-node-id="32:5551"]');
    const homeAside = document.querySelector('[data-node-id="32:5558"]');
    if (homeSortBox && homeAside && homeSortBox.parentElement) {
      const toolbarWrap = document.createElement('div');
      toolbarWrap.className = 'mobile-filter-toolbar';
      homeSortBox.parentElement.insertBefore(toolbarWrap, homeSortBox);
      toolbarWrap.appendChild(homeSortBox);

      homeMobileDrawer = setupMobileFilterDrawer({
        panelEl: homeAside,
        triggerHostEl: toolbarWrap,
        insertBeforeEl: homeSortBox,
        onClear: () => {
          const resetBtn = document.querySelector('[data-node-id="32:5565"]');
          if (resetBtn) resetBtn.click();
        },
        singularLabel: 'resultado',
        pluralLabel: 'resultados'
      });
    }

    applyHomeFilters();
  }

  let cursosInitialized = false;
  let academiasInitialized = false;
  let homeInitialized = false;

  async function bootFilters() {
    const page = document.body.getAttribute('data-page') || '';
    if (!window.CapacitadosData) return;
    try {
      if (page === 'index.html' && !homeInitialized) {
        homeInitialized = true;
        const cursos = await window.CapacitadosData.loadCursos();
        initHomePage(cursos);
      } else if (page === 'explorar-cursos.html' && !cursosInitialized) {
        cursosInitialized = true;
        const cursos = await window.CapacitadosData.loadCursos();
        initCursosFilters(cursos);
      } else if (page === 'academias.html' && !academiasInitialized) {
        academiasInitialized = true;
        const academias = await window.CapacitadosData.loadAcademias();
        initAcademiasFilters(academias);
      }
    } catch (err) {
      console.warn('[capacitados.ar] Error al inicializar filtros:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootFilters);
  } else {
    bootFilters();
  }
})();
