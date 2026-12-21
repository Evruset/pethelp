(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const root = '/api/catalog';
  const compareLimit = 3;
  const selectedBranches = new Map();
  const comparison = get('catalog-comparison');
  const logo = window.VETORA_EMBEDDED_ASSETS['assets/original-0.png'];
  const icon = window.VETORA_EMBEDDED_ASSETS['assets/vetora-library/clinic.png'];
  get('catalog-logo').src = logo;
  const demo = window.VETORA_DEMO_CATALOG === true;
  document.body.toggleAttribute('data-demo-catalog', demo);
  const scaleNames = { medium: 'Средняя клиника', large: 'Крупная сеть', major: 'Крупнейшая сеть' };
  get('demo-scale-control').hidden = !demo;
  get('catalog-reference').hidden = false;

  let clinics;
  let catalogRequest;
  let detailController;
  let comparisonController;
  let searchController;
  let searchTimer;
  let demoClinic;
  let demoSlotController;

  function element(tag, { className, text, ...attributes } = {}) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }

  function searchText(value) {
    return value.trim().toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
  }

  function clinicHref({ clinicId, locationId, serviceId }) {
    const params = new URLSearchParams({ clinicId, locationId });
    if (serviceId) params.set('serviceId', serviceId);
    return '#clinic?' + params;
  }

  function clinicEndpoint(clinicId, locationId) {
    return `${root}/${encodeURIComponent(clinicId)}/locations/${encodeURIComponent(locationId)}`;
  }

  function formatPrice({ amount, currency }) {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency', currency, maximumFractionDigits: 2,
    }).format(Number(amount));
  }

  function phoneLink(phone) {
    const number = phone?.replace(/[^+\d]/g, '');
    return number && /^\+?\d+$/.test(number) ? element('a', { href: `tel:${number}`, text: phone }) : null;
  }

  function demoPhoto(index, kind) {
    const columns = kind === 'doctor' ? 4 : 3;
    const image = element('div', { className: `demo-${kind}-photo`, 'aria-hidden': 'true' });
    image.style.backgroundPosition = `${(index % columns) * 100 / (columns - 1)}% ${Math.floor(index / columns) * 50}%`;
    return image;
  }

  function clinicCard(clinic) {
    const card = element('article', { className: demo ? 'clinic-card demo-clinic-card' : 'clinic-card' });
    const art = demo ? demoPhoto(clinic.photo, 'branch') : element('img', { className: 'clinic-photo', src: icon, alt: '' });
    const body = element('div', { className: 'clinic-body' });
    const heading = element('h3');
    heading.append(element('a', { href: clinicHref(clinic), text: clinic.name }));
    body.append(heading, element('p', { className: 'clinic-meta', text: clinic.address }));
    if (demo) body.append(element('p', { className: 'clinic-meta', text: scaleNames[clinic.scale] }));
    const phone = phoneLink(clinic.phone);
    if (phone) body.append(phone);
    body.append(compareButton(clinic));
    card.append(art, body);
    return card;
  }

  async function request(path, signal) {
    const response = await fetch(path, { signal });
    if (!response.ok) {
      const error = new Error('CATALOG_REQUEST_FAILED');
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function renderList() {
    if (!clinics) return;
    const words = searchText(get('catalog-query').value).split(/\s+/).filter(Boolean);
    const scale = demo ? get('demo-scale').value : '';
    const shown = clinics.filter(clinic => {
      if (scale && clinic.scale !== scale) return false;
      const description = searchText(`${clinic.name} ${clinic.address}`);
      return words.every(word => description.includes(word));
    });
    get('catalog-status').textContent = shown.length ? `Найдено клиник и филиалов: ${shown.length}` :
      words.length ? 'По вашему запросу клиники не найдены.' : 'В каталоге пока нет опубликованных клиник.';
    get('catalog-results').replaceChildren(...shown.map(clinicCard));
  }

  function offerCard(offer) {
    const card = element('article', { className: 'v-white-card v-catalog-list' });
    const heading = element('h3');
    heading.append(element('a', { href: clinicHref(offer), text: offer.name,
      'aria-label': `${offer.name}, ${offer.clinicName}, ${offer.address}` }));
    card.append(heading, element('p', { text: offer.clinicName }),
      element('p', { className: 'clinic-meta', text: offer.address }),
      element('strong', { text: formatPrice(offer.price) }),
      compareButton({ clinicId: offer.clinicId, locationId: offer.locationId, name: offer.clinicName,
        address: offer.address }));
    return card;
  }

  function updateCompareButton(button) {
    const selected = selectedBranches.has(button.dataset.compareId);
    button.setAttribute('aria-pressed', String(selected));
    button.disabled = !selected && selectedBranches.size >= compareLimit;
    button.textContent = selected ? 'В сравнении' : 'Сравнить';
  }

  function compareButton(clinic) {
    const key = `${clinic.clinicId}:${clinic.locationId}`;
    const button = element('button', { type: 'button', className: 'btn catalog-compare-toggle',
      'data-compare-id': key, 'aria-label': `Сравнить: ${clinic.name}, ${clinic.address}` });
    updateCompareButton(button);
    button.addEventListener('click', () => {
      if (selectedBranches.has(key)) selectedBranches.delete(key);
      else if (selectedBranches.size < compareLimit) selectedBranches.set(key, clinic);
      updateCompareControls();
    });
    return button;
  }

  function updateCompareControls() {
    const count = selectedBranches.size;
    get('catalog-compare-toolbar').hidden = !count;
    get('catalog-compare-count').textContent = `Выбрано филиалов: ${count} из ${compareLimit}`;
    get('catalog-compare-open').disabled = count < 2;
    document.querySelectorAll('[data-compare-id]').forEach(updateCompareButton);
  }

  async function loadComparedBranch(branch, panel, signal) {
    const originalName = element('h3', { text: branch.name });
    const state = element('p', { role: 'status', text: 'Загружаем услуги…' });
    panel.replaceChildren(originalName, element('p', { text: branch.address }), state);
    try {
      const clinic = await request(clinicEndpoint(branch.clinicId, branch.locationId), signal);
      if (signal.aborted) return;
      const services = element('ul');
      services.append(...clinic.services.map(service =>
        element('li', { text: `${service.name} · ${formatPrice(service.price)}` })));
      const heading = element('h3', { text: clinic.name });
      const contacts = element('p', { text: clinic.address });
      const phone = phoneLink(clinic.phone);
      const status = element('p', { role: 'status', text: clinic.services.length ?
        `Опубликовано услуг: ${clinic.services.length}` : 'Услуги пока не опубликованы.' });
      const link = element('a', { className: 'btn', href: clinicHref(clinic), text: 'Открыть клинику',
        'aria-label': `Открыть клинику: ${clinic.name}, ${clinic.address}` });
      const photo = demo ? demoPhoto(clinic.photo, 'branch') : element('img', { src: icon, alt: '' });
      panel.replaceChildren(photo, heading, contacts);
      if (phone) panel.append(phone);
      panel.append(status);
      if (clinic.services.length) panel.append(services);
      panel.append(link);
    } catch (error) {
      if (signal.aborted) return;
      if (error.status === 404) {
        state.textContent = 'Этот филиал больше недоступен в каталоге.';
        return;
      }
      state.textContent = 'Не удалось загрузить услуги филиала.';
      const retry = element('button', { className: 'btn', type: 'button', text: 'Повторить загрузку' });
      retry.addEventListener('click', () => {
        panel.focus();
        void loadComparedBranch(branch, panel, signal);
      });
      panel.append(retry);
    }
  }

  function openComparison() {
    if (selectedBranches.size < 2 || comparison.open) return;
    const controller = new AbortController();
    comparisonController = controller;
    const grid = get('catalog-compare-grid');
    grid.replaceChildren();
    comparison.showModal();
    for (const branch of selectedBranches.values()) {
      const panel = element('div', { tabindex: '-1' });
      grid.append(panel);
      void loadComparedBranch(branch, panel, controller.signal);
    }
  }

  function closeComparison() {
    comparisonController?.abort();
    if (comparison.open) comparison.close();
  }

  function searchServices() {
    clearTimeout(searchTimer);
    searchController?.abort();
    const query = get('catalog-query').value.trim();
    const section = get('service-results');
    section.hidden = !query;
    get('service-offers').replaceChildren();
    get('service-retry').hidden = true;
    if (!query) return;

    const controller = new AbortController();
    searchController = controller;
    get('service-status').textContent = 'Ищем услуги…';
    searchTimer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query });
        if (demo && get('demo-scale').value) params.set('scale', get('demo-scale').value);
        const { offers, hasMore } = await request(`${root}/services?${params}`, controller.signal);
        if (controller.signal.aborted) return;
        get('service-offers').replaceChildren(...offers.map(offerCard));
        get('service-status').textContent = hasMore ? 'Показаны первые результаты. Уточните запрос. Цены справочные.' :
          offers.length ? `Найдено предложений: ${offers.length}. Цены справочные.` : 'Услуги по этому запросу не найдены.';
      } catch {
        if (controller.signal.aborted) return;
        get('service-status').textContent = 'Поиск услуг временно недоступен.';
        get('service-retry').hidden = false;
      }
    }, 250);
  }

  function updateSearch() {
    renderList();
    searchServices();
  }

  async function loadCatalog() {
    if (catalogRequest) return catalogRequest;
    get('catalog-status').textContent = 'Загружаем клиники…';
    get('catalog-retry').hidden = true;
    catalogRequest = request(root).then(data => {
      clinics = data.clinics;
      get('catalog-search').hidden = false;
      renderList();
    }).catch(() => {
      get('catalog-status').textContent = 'Каталог временно недоступен.';
      get('catalog-retry').hidden = false;
    }).finally(() => {
      catalogRequest = undefined;
    });
    return catalogRequest;
  }

  function fillDemoDoctors() {
    const serviceId = get('demo-service').value;
    get('demo-doctor').replaceChildren(element('option', { value: '', text: 'Любой врач' }),
      ...demoClinic.doctors.filter(doctor => doctor.serviceIds.includes(serviceId))
        .map(doctor => element('option', { value: doctor.doctorId, text: doctor.name })));
  }

  async function loadDemoSlots() {
    demoSlotController?.abort();
    const controller = new AbortController();
    demoSlotController = controller;
    const status = get('demo-slot-status');
    const buttons = get('demo-time-buttons');
    const selection = get('demo-selection');
    buttons.replaceChildren();
    selection.textContent = '';
    status.textContent = 'Загружаем свободное время…';
    const serviceId = get('demo-service').value;
    const params = new URLSearchParams({ doctorId: get('demo-doctor').value });
    const path = clinicEndpoint(demoClinic.clinicId, demoClinic.locationId);
    try {
      const { slots, timezone } = await request(
        `${path}/services/${encodeURIComponent(serviceId)}/availability?${params}`, controller.signal);
      if (controller.signal.aborted) return;
      const date = new Intl.DateTimeFormat('ru-RU', {
        weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: timezone,
      });
      status.textContent = slots.length ? 'Окна на ближайшие семь дней. Время московское.' :
        'На это время нет свободных окон.';
      buttons.replaceChildren(...slots.map(slot => {
        const label = `${date.format(new Date(slot.startsAt))} · ${slot.doctorName}`;
        const button = element('button', { type: 'button', className: 'btn', text: label, 'aria-pressed': 'false' });
        button.addEventListener('click', () => {
          for (const other of buttons.children) other.setAttribute('aria-pressed', String(other === button));
        selection.textContent = `Вы выбрали время: ${label}. Выбор не создаёт запись.`;
        });
        return button;
      }));
    } catch {
      if (!controller.signal.aborted) status.textContent = 'Не удалось загрузить расписание.';
    }
  }

  function renderDemoClinic(clinic, serviceId) {
    demoClinic = clinic;
    const cover = get('demo-branch-cover');
    cover.replaceChildren(demoPhoto(clinic.photo, 'branch'));
    cover.hidden = false;
    get('demo-doctors').hidden = false;
    get('demo-slots-panel').hidden = false;
    const service = get('demo-service');
    service.replaceChildren(...clinic.services.map(item => element('option', { value: item.serviceId, text: item.name })));
    if (clinic.services.some(item => item.serviceId === serviceId)) service.value = serviceId;
    get('demo-doctor-grid').replaceChildren(...clinic.doctors.map(doctor => {
      const card = element('article', { className: 'v-white-card v-catalog-list' });
      const button = element('button', { type: 'button', className: 'btn', text: 'Посмотреть время',
        'aria-label': `Посмотреть время: ${doctor.name}` });
      button.addEventListener('click', () => {
        if (!doctor.serviceIds.includes(service.value)) service.value = doctor.serviceIds[0];
        fillDemoDoctors();
        get('demo-doctor').value = doctor.doctorId;
        void loadDemoSlots();
        get('demo-slots-title').focus();
      });
      card.append(demoPhoto(doctor.photo, 'doctor'), element('h3', { text: doctor.name }),
        element('p', { text: doctor.specialty }), element('p', { text: `Стаж: ${doctor.experience} лет` }), button);
      return card;
    }));
    fillDemoDoctors();
    void loadDemoSlots();
  }

  function renderClinic(clinic, serviceId) {
    get('clinic-name').textContent = clinic.name;
    const contacts = get('clinic-contacts');
    contacts.append(element('p', { text: clinic.address }));
    if (demo) contacts.append(element('p', { text: `Часы работы: ${clinic.hours}` }));
    const phone = phoneLink(clinic.phone);
    if (phone) contacts.append(phone);
    get('clinic-status').textContent = clinic.services.length ? 'Стоимость указана для справки.' :
      'Клиника пока не опубликовала услуги.';
    get('clinic-services').hidden = !clinic.services.length;
    let selectedService;
    const prices = clinic.services.map(service => {
      const row = element('li', { text: `${service.name} · ${formatPrice(service.price)}` });
      if (serviceId === service.serviceId) {
        row.setAttribute('aria-current', 'true');
        row.tabIndex = -1;
        selectedService = row;
      }
      return row;
    });
    const list = element('ul');
    list.append(...prices);
    get('clinic-prices').replaceChildren(list);
    if (serviceId && !selectedService) {
      get('clinic-status').textContent = 'Выбранная услуга больше не опубликована в этом филиале.';
    }
    if (demo) renderDemoClinic(clinic, serviceId);
    (selectedService ?? get('clinic-name')).focus();
  }

  async function renderRoute() {
    closeComparison();
    detailController?.abort();
    demoSlotController?.abort();
    get('demo-branch-cover').hidden = true;
    get('demo-doctors').hidden = true;
    get('demo-slots-panel').hidden = true;
    const [page, query] = location.hash.slice(1).split('?', 2);
    const detail = page === 'clinic';
    get('catalog-list').hidden = detail;
    get('catalog-detail').hidden = !detail;
    if (!detail) {
      if (!clinics) await loadCatalog();
      return;
    }

    const controller = new AbortController();
    detailController = controller;
    const params = new URLSearchParams(query);
    const clinicId = params.get('clinicId') ?? '';
    const locationId = params.get('locationId') ?? '';
    get('clinic-name').textContent = 'Карточка клиники';
    get('clinic-contacts').replaceChildren();
    get('clinic-services').hidden = true;
    get('clinic-retry').hidden = true;
    get('clinic-status').textContent = 'Загружаем услуги…';
    try {
      const clinic = await request(clinicEndpoint(clinicId, locationId), controller.signal);
      if (!controller.signal.aborted) {
        renderClinic(clinic, params.get('serviceId'));
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      get('clinic-status').textContent = error.status === 404 ? 'Этот филиал больше недоступен в каталоге.' :
        'Не удалось загрузить карточку клиники.';
      get('clinic-retry').hidden = error.status === 404;
    }
  }

  get('catalog-query').addEventListener('input', updateSearch);
  get('demo-scale').addEventListener('change', updateSearch);
  get('demo-service').addEventListener('change', () => {
    fillDemoDoctors();
    void loadDemoSlots();
  });
  get('demo-doctor').addEventListener('change', loadDemoSlots);
  get('catalog-search').addEventListener('submit', event => event.preventDefault());
  get('catalog-search').addEventListener('reset', () => requestAnimationFrame(updateSearch));
  get('catalog-retry').addEventListener('click', loadCatalog);
  get('service-retry').addEventListener('click', searchServices);
  get('clinic-retry').addEventListener('click', renderRoute);
  get('catalog-compare-clear').addEventListener('click', () => {
    selectedBranches.clear();
    updateCompareControls();
    get('catalog-query').focus();
  });
  get('catalog-compare-open').addEventListener('click', openComparison);
  get('catalog-compare-close').addEventListener('click', closeComparison);
  comparison.addEventListener('cancel', event => {
    event.preventDefault();
    closeComparison();
  });
  window.addEventListener('hashchange', renderRoute);
  void renderRoute();
})();
