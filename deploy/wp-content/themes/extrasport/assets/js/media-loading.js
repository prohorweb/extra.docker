(function () {
	function isShown(el) {
		return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
	}

	function playMuted(video) {
		video.muted = true;
		var attempt = video.play();
		if (attempt && typeof attempt.catch === 'function') {
			attempt.catch(function () {
				video.addEventListener('canplay', function () {
					if (!video.paused) {
						return;
					}
					video.play().catch(function () {});
				}, { once: true });
			});
		}
	}

	function activate(video) {
		if (!isShown(video)) {
			return;
		}
		if (video.dataset.mediaActive !== '1') {
			video.dataset.mediaActive = '1';
			video.preload = 'auto';
			video.setAttribute('autoplay', '');
			if (video.readyState === 0) {
				video.load();
			}
		}
		if (video.paused) {
			playMuted(video);
		}
	}

	function servicesInView() {
		var section = document.querySelector('#services');
		if (!section) {
			return false;
		}
		var rect = section.getBoundingClientRect();
		var visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
		return visible > Math.min(120, window.innerHeight * 0.18);
	}

	var serviceVideos = Array.prototype.slice.call(document.querySelectorAll('#services video[data-defer-video]'));
	var otherVideos = Array.prototype.slice.call(document.querySelectorAll('video[data-defer-video]')).filter(function (video) {
		return !video.closest('#services');
	});

	function syncServiceVideos() {
		if (!servicesInView()) {
			serviceVideos.forEach(function (video) {
				video.pause();
				video.removeAttribute('autoplay');
				if (video.dataset.mediaActive !== '1') {
					video.preload = 'none';
				}
			});
			return;
		}
		serviceVideos.forEach(activate);
	}

	if (serviceVideos.length) {
		window.addEventListener('scroll', syncServiceVideos, { passive: true });
		window.addEventListener('resize', syncServiceVideos);
		if ('IntersectionObserver' in window) {
			var services = document.querySelector('#services');
			if (services) {
				new IntersectionObserver(syncServiceVideos, { threshold: [0, 0.15, 0.35, 0.6] }).observe(services);
			}
		}
		syncServiceVideos();
	}

	if ('IntersectionObserver' in window) {
		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					activate(entry.target);
				}
			});
		}, { rootMargin: '120px 0px' });
		otherVideos.forEach(function (video) {
			observer.observe(video);
		});
	} else {
		otherVideos.forEach(activate);
	}

	document.querySelectorAll('video[data-hero-video]').forEach(function (video) {
		if (isShown(video)) {
			playMuted(video);
		}
	});
})();
