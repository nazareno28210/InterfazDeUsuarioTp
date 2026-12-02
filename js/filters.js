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
        if (rule) {
          const count = allCursos.filter((c) => c.rubro === rule.rubro).length;
          const countP = Array.from(card.querySelectorAll('p')).find((p) => /\+?\d+\s*cursos/i.test(p.textContent || ''));
          if (countP) {
            countP.textContent = count > 0 ? `${count} ${count === 1 ? 'curso activo' : 'cursos activos'}` : 'Próxima apertura';
          }
        }
        card.setAttribute('data-wired', 'true');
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
      toggleBtn.addEventListener('click', () => {
        isCollapsed = !isCollapsed;
        catGrid.style.display = isCollapsed ? 'none' : '';
        toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
        toggleBtn.innerHTML = isCollapsed
          ? '<span>Mostrar categorías</span><span aria-hidden="true">▼</span>'
          : '<span>Ocultar categorías</span><span aria-hidden="true">▲</span>';
        if (catSection) {
          catSection.style.paddingTop = isCollapsed ? '24px' : '';
          catSection.style.paddingBottom = isCollapsed ? '24px' : '';
        }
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

    function applyHomeFilters() {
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
      if (state.sort === 'Menor arancel') result.sort((a, b) => a.precio - b.precio);
      else if (state.sort === 'Mayor valoración (4.8+)') result.sort((a, b) => b.rating - a.rating || b.resenas - a.resenas);
      else if (state.sort === 'Próximos a iniciar') result.sort((a, b) => (b.cuposUrgente ? 1 : 0) - (a.cuposUrgente ? 1 : 0));
      else if (state.sort === 'Gratuitos / Becados') result.sort((a, b) => (a.precio === 0 ? 0 : 1) - (b.precio === 0 ? 0 : 1));
      else result.sort((a, b) => b.resenas - a.resenas);

      // Mostrar hasta 9 cursos en inicio (o todos si filtró)
      const hasActiveFilter = q || state.rubro !== 'todos' || state.modalidades.size > 0 || state.duraciones.size > 0 || state.niveles.size > 0 || state.maxPrecio < 45000;
      const toRender = hasActiveFilter ? result : result.slice(0, 6);
      window.CapacitadosData.renderCursosGrid(toRender, homeGrid);

      const subtitleP = document.querySelector('[data-node-id="32:5550"] p');
      if (subtitleP) {
        subtitleP.textContent = hasActiveFilter
          ? `Mostrando ${result.length} ${result.length === 1 ? 'capacitación encontrada' : 'capacitaciones encontradas'} según tus filtros.`
          : `Mostrando ${toRender.length} de ${allCursos.length} capacitaciones activas. Filtrá por modalidad, carga horaria o presupuesto.`;
      }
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
