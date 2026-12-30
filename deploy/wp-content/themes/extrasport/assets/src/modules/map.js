/**
 * Leaflet map — contacts section
 */

const DEFAULT_COORDS = [59.8533, 30.3497];
const MAP_STYLE_PATH = 'assets/map/dark-ru.json';
const MAP_ATTRIBUTION =
	'OpenFreeMap &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// Coordinates of subway stations named in club contact fields. Names come from club metro text.
const METRO_STATIONS = {
	'Проспект Славы': [59.8567134, 30.3953006],
	Московская: [59.8514032, 30.3223819],
	Озерки: [60.0353185, 30.3210297],
	Академическая: [60.012116, 30.392738],
	'Проспект Просвещения': [60.0494229, 30.3329039],
};

function parseCoords(value) {
	const parts = String(value || '')
		.split(',')
		.map((part) => Number(part.trim()));

	if (parts.length === 2 && parts.every(Number.isFinite)) {
		return parts;
	}

	return DEFAULT_COORDS.slice();
}

function parseMetroStations(value) {
	return String(value || '')
		.split(',')
		.map((part) => part.replace(/^\s*м\.\s*/i, '').trim())
		.filter(Boolean);
}

function escapeHtml(value) {
	return String(value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}


function themeAssetUrl(relativePath) {
	const script = document.getElementById('leaflet-js');
	if (script && script.src) {
		return script.src.replace(/assets\/vendor\/leaflet\/leaflet\.js.*$/, relativePath);
	}

	return '/wp-content/themes/extrasport/' + relativePath;
}

function loadStylesheet(href) {
	if ([...document.querySelectorAll('link[rel="stylesheet"]')].some((link) => link.href === href)) {
		return Promise.resolve();
	}

	return new Promise((resolve, reject) => {
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = href;
		link.onload = () => resolve();
		link.onerror = () => reject(new Error('stylesheet'));
		document.head.appendChild(link);
	});
}

function loadScript(src) {
	const existing = [...document.scripts].find((script) => script.src === src);
	if (existing) {
		if (existing.dataset.loaded === '1') {
			return Promise.resolve();
		}
		return new Promise((resolve, reject) => {
			existing.addEventListener('load', () => resolve(), { once: true });
			existing.addEventListener('error', () => reject(new Error('script')), { once: true });
		});
	}

	return new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = src;
		script.async = false;
		script.onload = () => {
			script.dataset.loaded = '1';
			resolve();
		};
		script.onerror = () => reject(new Error('script'));
		document.head.appendChild(script);
	});
}

function whenMapLibsReady() {
	const leaflet = window.extrasportLeaflet;
	if (leaflet && window.maplibregl && typeof leaflet.maplibreGL === 'function') {
		return Promise.resolve();
	}

	if (whenMapLibsReady.pending) {
		return whenMapLibsReady.pending;
	}

	whenMapLibsReady.pending = loadStylesheet(themeAssetUrl('assets/vendor/maplibre/maplibre-gl.css'))
		.then(() => loadScript(themeAssetUrl('assets/vendor/maplibre/maplibre-gl.js')))
		.then(() => loadScript(themeAssetUrl('assets/vendor/maplibre/leaflet-maplibre-gl.js')))
		.then(() => {
			if (!window.extrasportLeaflet || typeof window.extrasportLeaflet.maplibreGL !== 'function') {
				throw new Error('maplibre');
			}
		})
		.finally(() => {
			whenMapLibsReady.pending = null;
		});

	return whenMapLibsReady.pending;
}

function isNarrowViewport() {
	return window.matchMedia('(max-width: 767px)').matches;
}

function whenLeafletReady(callback) {
	if (typeof window.extrasportLeaflet !== 'undefined') {
		callback();
		return;
	}

	const script = document.getElementById('leaflet-js');
	if (script && !script.dataset.mapWait) {
		script.dataset.mapWait = '1';
		script.addEventListener('load', callback, { once: true });
	}
}

function createMarkerIcon(markerUrl) {
	if (!markerUrl) {
		return undefined;
	}

	return window.extrasportLeaflet.icon({
		iconUrl: markerUrl,
		iconSize: [57, 80],
		iconAnchor: [28, 80],
		popupAnchor: [0, -72],
		tooltipAnchor: [16, -58],
	});
}

function createMetroIcon(name, labelAbove) {
	return window.extrasportLeaflet.divIcon({
		className: labelAbove ? 'map-metro-icon map-metro-icon--above' : 'map-metro-icon',
		html:
			'<span class="map-metro-icon__dot" aria-hidden="true">М</span>' +
			'<span class="map-metro-icon__label">' +
			escapeHtml(name) +
			'</span>',
		iconSize: [148, 28],
		iconAnchor: [14, 14],
		popupAnchor: [0, -12],
	});
}

function addMetroStations(map, metroText, clubCoords) {
	const points = [];

	parseMetroStations(metroText).forEach((name) => {
		const coords = METRO_STATIONS[name];
		if (!coords) {
			return;
		}

		window.extrasportLeaflet
			.marker(coords, {
				icon: createMetroIcon(name, Boolean(clubCoords && coords[0] > clubCoords[0])),
				title: name,
				alt: name,
				keyboard: false,
				zIndexOffset: -250,
			})
			.addTo(map);

		points.push(coords);
	});

	return points;
}


function ensureStreetLabelFilter() {
	if (document.getElementById('map-close-street-labels')) {
		return;
	}

	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('width', '0');
	svg.setAttribute('height', '0');
	svg.setAttribute('aria-hidden', 'true');
	svg.style.position = 'absolute';
	svg.innerHTML =
		'<filter id="map-close-street-labels" color-interpolation-filters="sRGB">' +
		'<feComponentTransfer>' +
		'<feFuncR type="table" tableValues="0.05 0.07 0.09 0.11 0.13 0.15 0.22 0.97 1 1 1 1 1 1 1 1 1"/>' +
		'<feFuncG type="table" tableValues="0.05 0.07 0.09 0.11 0.13 0.15 0.22 0.97 1 1 1 1 1 1 1 1 1"/>' +
		'<feFuncB type="table" tableValues="0.05 0.07 0.09 0.11 0.13 0.15 0.22 0.97 1 1 1 1 1 1 1 1 1"/>' +
		'</feComponentTransfer>' +
		'</filter>';
	document.body.appendChild(svg);
}

function bindMobileDrag(map, mapEl) {
	if (!isNarrowViewport()) {
		return;
	}

	map.dragging.disable();
	mapEl.classList.add('is-map-scroll');

	const enableDrag = () => {
		if (!isNarrowViewport()) {
			return;
		}
		map.dragging.enable();
		mapEl.classList.remove('is-map-scroll');
		mapEl.classList.add('is-map-active');
	};

	map.on('click', enableDrag);
	mapEl.addEventListener(
		'touchstart',
		(event) => {
			if (event.touches.length > 1) {
				enableDrag();
			}
		},
		{ passive: true }
	);

	const media = window.matchMedia('(max-width: 767px)');
	const onViewportChange = () => {
		if (media.matches) {
			if (!mapEl.classList.contains('is-map-active')) {
				map.dragging.disable();
				mapEl.classList.add('is-map-scroll');
			}
			return;
		}

		map.dragging.enable();
		mapEl.classList.remove('is-map-scroll', 'is-map-active');
		map.scrollWheelZoom.enable();
	};

	if (typeof media.addEventListener === 'function') {
		media.addEventListener('change', onViewportChange);
	} else {
		media.addListener(onViewportChange);
	}
}

export function initMap() {
	const mapEl = document.getElementById('map');
	if (!mapEl || mapEl.dataset.mapReady === '1') {
		return;
	}

	whenLeafletReady(() => {
		if (typeof window.extrasportLeaflet === 'undefined' || mapEl.dataset.mapReady === '1') {
			return;
		}

		whenMapLibsReady()
			.then(() => startMap(mapEl))
			.catch(() => {
				mapEl.dataset.mapReady = '';
			});
	});
}

function startMap(mapEl) {
		if (mapEl.dataset.mapReady === '1') {
			return;
		}

		mapEl.dataset.mapReady = '1';
		ensureStreetLabelFilter();

		const coords = parseCoords(mapEl.dataset.coords);
		const title = mapEl.dataset.title || 'ExtraSport';
		const hint = mapEl.dataset.hint || title;
		const balloon = mapEl.dataset.balloon || hint;
		const narrow = isNarrowViewport();
		const desktopOffset = window.innerWidth >= 768 ? 200 : 0;
		const L = window.extrasportLeaflet;

		const map = L.map(mapEl, {
			center: coords,
			zoom: 14,
			scrollWheelZoom: !narrow,
			dragging: !narrow,
			zoomControl: true,
			attributionControl: true,
		});

		L.maplibreGL({
			style: themeAssetUrl(MAP_STYLE_PATH),
			attribution: MAP_ATTRIBUTION,
			interactive: false,
		}).addTo(map);

		const syncStreetLabels = () => {
			mapEl.classList.toggle('is-map-close', map.getZoom() >= 15);
		};
		map.on('zoomend', syncStreetLabels);
		syncStreetLabels();

		const marker = L.marker(coords, {
			icon: createMarkerIcon(mapEl.dataset.marker || ''),
			title,
			alt: title,
			zIndexOffset: 400,
		}).addTo(map);

		marker.bindTooltip(escapeHtml(hint));
		marker.bindPopup(
			'<strong>' + escapeHtml(title) + '</strong><br>' + escapeHtml(balloon)
		);

		const metroPoints = addMetroStations(map, mapEl.dataset.metro || '', coords);
		const fitMetroBounds = () => {
			if (!metroPoints.length) {
				return;
			}
			const bounds = L.latLngBounds([coords].concat(metroPoints));
			map.fitBounds(bounds, {
				paddingTopLeft: narrow ? [56, 72] : [36, 72],
				paddingBottomRight: narrow ? [148, 72] : [170, 56],
				maxZoom: narrow ? 13 : 14,
				animate: false,
			});
		};

		if (metroPoints.length) {
			fitMetroBounds();
		} else if (desktopOffset) {
			map.panBy([-desktopOffset, 0], { animate: false });
		}

		bindMobileDrag(map, mapEl);

		const refreshSize = () => {
			map.invalidateSize({ pan: false });
			fitMetroBounds();
		};

		window.addEventListener('resize', refreshSize);
		window.setTimeout(refreshSize, 0);
		window.setTimeout(refreshSize, 250);
}
