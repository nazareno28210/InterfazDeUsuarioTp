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
          aria-label="Arancel máximo en ARS"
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
        { id: '32:6369', fn: (c) => c.ciudad === 'Río Grande' },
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
        pill.classList.remove('bg-[#173b32]', 'bg-[#e5f0eb]');
        pill.classList.add(isActive ? 'bg-[#173b32]' : 'bg-[#e5f0eb]');
        pill.querySelectorAll('div, p').forEach((el) => {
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
    function applyCursosFilters() {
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
      if (state.sort === 'Menor arancel') {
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

      window.CapacitadosData.renderCursosGrid(result, gridContainer);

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
      if (activeChip && activeChipText) {
        const hasFilter = state.pillRubro !== 'todos' || state.academiaParam || state.query.trim() !== '';
        if (hasFilter) {
          activeChipText.textContent = state.pillRubro !== 'todos'
            ? state.pillRubro
            : state.academiaParam
              ? `Academia: ${state.academiaParam}`
              : `Búsqueda: "${state.query.trim()}"`;
          activeChip.style.display = 'flex';
        } else {
          activeChip.style.display = 'none';
        }
      }
    }

    // Leer parámetros iniciales de URL (?filtro=, ?academia=, ?q=)
    const params = new URLSearchParams(window.location.search);
    const filtroUrl = normalizeText(params.get('filtro') || '');
    const academiaUrl = params.get('academia') || '';
    const queryUrl = params.get('q') || '';

    if (filtroUrl.includes('gastronom')) {
      state.pillRubro = 'Gastronomía Argentina';
      state.rubros.add('Gastronomía Argentina');
      const cb = document.querySelector('input.real-checkbox[data-node-id="32:6452"]');
      if (cb) {
        cb.checked = true;
        cb.closest('label')?.classList.add('filter-label-active');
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
    }

    applyAcademiasFilters();
  }

  let cursosInitialized = false;
  let academiasInitialized = false;

  async function bootFilters() {
    const page = document.body.getAttribute('data-page') || '';
    if (!window.CapacitadosData) return;
    try {
      if (page === 'explorar-cursos.html' && !cursosInitialized) {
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
