<?php
/**
 * Animated homepage banners for the ExtraSport slider.
 *
 * @package ExtraSport
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Animated banner templates available to the slider.
 *
 * @return array<string, array<string, string>>
 */
function extrasport_get_hero_banner_templates() {
	return array(
		'autumn' => array(
			'label'    => __( 'Осенняя распродажа', 'extrasport' ),
			'css'      => 'autumn/autumn-banner.css',
			'js'       => 'autumn/autumn-banner.js',
			'fallback' => 'autumn/fallback/autumn-desktop-2436x1080.jpg',
		),
		'sun'    => array(
			'label'    => __( 'Целый год', 'extrasport' ),
			'css'      => 'sun/sun-banner.css',
			'js'       => 'sun/sun-banner.js',
			'fallback' => 'sun/fallback/sun-desktop-1920x1080.jpg',
		),
		'swim'   => array(
			'label'    => __( 'Школа плавания', 'extrasport' ),
			'css'      => 'swim/swim-banner.css',
			'js'       => 'swim/swim-banner.js',
			'fallback' => 'swim/fallback/swim-desktop-1920x1080.jpg',
		),
		'pool'   => array(
			'label'    => __( 'Год фитнеса + бассейн', 'extrasport' ),
			'css'      => 'pool/pool-banner.css',
			'js'       => 'pool/pool-banner.js',
			'fallback' => 'pool/fallback/pool-desktop-1920x1080.jpg',
		),
	);
}

/**
 * Theme URI for hero banner assets.
 *
 * @param string $relative Relative path inside assets/hero-banners.
 * @return string
 */
function extrasport_hero_banner_asset_uri( $relative ) {
	return trailingslashit( EXTRASPORT_URI ) . 'assets/hero-banners/' . ltrim( $relative, '/' );
}

/**
 * Whether the current request should load animated banner assets.
 *
 * @return bool
 */
function extrasport_should_enqueue_hero_banners() {
	return is_front_page() && in_array( extrasport_get_current_club_slug(), array( 'extrasport', 'devision' ), true );
}

/**
 * Banner edge colors for the current club.
 *
 * @return array{from: string, mid: string, line: string}
 */
function extrasport_get_hero_banner_edge_colors() {
	if ( extrasport_is_devision_site() ) {
		$brand = extrasport_get_brand();

		return array(
			'from' => $brand['primary'],
			'mid'  => '#8fce4a',
			'line' => 'rgba(116,183,46,.22)',
		);
	}

	return array(
		'from' => '#ff5724',
		'mid'  => '#ffb03a',
		'line' => 'rgba(255,120,40,.22)',
	);
}

/**
 * Enqueue animated banner styles and scripts on club homepages.
 *
 * @return void
 */
function extrasport_enqueue_hero_banners() {
	if ( ! extrasport_should_enqueue_hero_banners() ) {
		return;
	}

	$base        = EXTRASPORT_DIR . '/assets/hero-banners';
	$css         = $base . '/hero-banners.css';
	$is_devision = extrasport_is_devision_site();

	if ( file_exists( $css ) ) {
		wp_enqueue_style(
			'extrasport-hero-banners',
			extrasport_hero_banner_asset_uri( 'hero-banners.css' ),
			array(),
			(string) filemtime( $css )
		);
	}

	$gsap = $base . '/autumn/vendor/gsap.min.js';
	if ( file_exists( $gsap ) ) {
		wp_enqueue_script(
			'extrasport-hero-gsap',
			extrasport_hero_banner_asset_uri( 'autumn/vendor/gsap.min.js' ),
			array(),
			'3.12.5',
			true
		);
	}

	$style_deps = array( 'extrasport-hero-banners' );

	$used_templates = array();
	if ( function_exists( 'extrasport_get_front_page_banners' ) ) {
		foreach ( extrasport_get_front_page_banners() as $banner ) {
			$used_key = (string) get_post_meta( $banner->ID, '_banner_template', true );
			if ( '' !== $used_key ) {
				$used_templates[ $used_key ] = true;
			}
		}
	}

	foreach ( extrasport_get_hero_banner_templates() as $key => $template ) {
		if ( $used_templates && empty( $used_templates[ $key ] ) ) {
			continue;
		}
		$css_path = $base . '/' . $template['css'];
		$js_rel   = $template['js'];
		if ( $is_devision && in_array( $key, array( 'sun', 'pool' ), true ) ) {
			$js_rel = 'devision/' . basename( $template['js'] );
		}
		$js_path = $base . '/' . $js_rel;

		if ( file_exists( $css_path ) ) {
			wp_enqueue_style(
				'extrasport-hero-banner-' . $key,
				extrasport_hero_banner_asset_uri( $template['css'] ),
				array( 'extrasport-hero-banners' ),
				(string) filemtime( $css_path )
			);
			$style_deps[] = 'extrasport-hero-banner-' . $key;
		}

		if ( file_exists( $js_path ) ) {
			wp_enqueue_script(
				'extrasport-hero-banner-' . $key,
				extrasport_hero_banner_asset_uri( $js_rel ),
				array( 'extrasport-hero-gsap' ),
				(string) filemtime( $js_path ),
				true
			);
		}
	}

	if ( $is_devision ) {
		$devision_css = $base . '/devision/hero-banners-devision.css';
		if ( file_exists( $devision_css ) ) {
			wp_enqueue_style(
				'extrasport-hero-banners-devision',
				extrasport_hero_banner_asset_uri( 'devision/hero-banners-devision.css' ),
				$style_deps,
				(string) filemtime( $devision_css )
			);
		}
	}
}
add_action( 'wp_enqueue_scripts', 'extrasport_enqueue_hero_banners', 20 );

/**
 * Banner field value with a fallback.
 *
 * @param int    $post_id Banner ID.
 * @param string $key     Meta key without leading underscore prefix handling.
 * @param string $fallback Fallback text.
 * @return string
 */
function extrasport_get_banner_field( $post_id, $key, $fallback = '' ) {
	$value = (string) get_post_meta( $post_id, $key, true );
	return '' !== $value ? $value : $fallback;
}

/**
 * Render one animated banner slide.
 *
 * @param WP_Post $banner    Banner post.
 * @param bool    $is_active Whether this slide starts active.
 * @return bool True when an animated template was rendered.
 */
function extrasport_render_animated_banner_slide( WP_Post $banner, $is_active = false ) {
	$template_key = (string) get_post_meta( $banner->ID, '_banner_template', true );
	$templates    = extrasport_get_hero_banner_templates();

	if ( ! isset( $templates[ $template_key ] ) ) {
		return false;
	}

	$uid        = 'b' . (int) $banner->ID . '-' . wp_unique_id();
	$title_1    = extrasport_get_banner_field( $banner->ID, '_banner_title_line_1', $banner->post_title );
	$title_2    = extrasport_get_banner_field( $banner->ID, '_banner_title_line_2' );
	$subtitle_1 = extrasport_get_banner_field( $banner->ID, '_banner_subtitle_line_1' );
	$subtitle_2 = extrasport_get_banner_field( $banner->ID, '_banner_subtitle_line_2' );
	$price      = extrasport_get_banner_field( $banner->ID, '_banner_price' );
	$cta        = extrasport_get_banner_field( $banner->ID, '_banner_cta', __( 'Узнать подробнее', 'extrasport' ) );
	$link       = extrasport_get_banner_field( $banner->ID, '_banner_link', home_url( '/actions/' ) );
	$aria       = trim( $title_1 . ' ' . $title_2 . ( $price ? ': ' . $price . ' ₽' : '' ) );
	$img        = extrasport_hero_banner_asset_uri( '' );
	$edge       = extrasport_get_hero_banner_edge_colors();
	?>
	<div data-carousel-slide class="carousel-slide carousel-slide--banner<?php echo $is_active ? ' is-active' : ''; ?>" aria-hidden="<?php echo $is_active ? 'false' : 'true'; ?>">
		<?php if ( 'autumn' === $template_key ) : ?>
			<div class="es-hero-box">
				<section class="es-hero is-pre" aria-label="<?php echo esc_attr( $aria ); ?>">
					<div class="es-layer es-glows" aria-hidden="true">
						<div class="es-glow g1"><i></i></div><div class="es-glow g2"><i></i></div><div class="es-glow g3"><i></i></div><div class="es-glow g4"><i></i></div>
					</div>
					<div class="es-layer" aria-hidden="true"><div class="es-floor"></div></div>
					<div class="es-layer es-dots" aria-hidden="true"></div>
					<div class="es-layer es-sweep" aria-hidden="true"></div>
					<div class="es-chevrons" aria-hidden="true"><div class="es-chev"></div><div class="es-chev"></div><div class="es-chev"></div></div>
					<div class="es-rim" aria-hidden="true"></div>
					<img class="es-person" src="<?php echo esc_url( extrasport_hero_banner_asset_uri( 'autumn/img/girl.webp' ) ); ?>" decoding="async" alt="" width="830" height="1080">
					<div class="es-content">
						<h2 class="es-plate"><span class="es-line"><span><?php echo esc_html( $title_1 ); ?></span></span><?php if ( $title_2 ) : ?><span class="es-line"><span><?php echo esc_html( $title_2 ); ?></span></span><?php endif; ?></h2>
						<?php if ( $subtitle_1 || $subtitle_2 ) : ?>
							<p class="es-sub"><?php if ( $subtitle_1 ) : ?><span class="es-line"><span><?php echo esc_html( $subtitle_1 ); ?></span></span><?php endif; ?><?php if ( $subtitle_2 ) : ?><span class="es-line"><span><?php echo esc_html( $subtitle_2 ); ?></span></span><?php endif; ?></p>
						<?php endif; ?>
						<?php if ( $price ) : ?>
							<p class="es-price"><span class="halo"></span><span class="tube"><?php echo esc_html( $price ); ?></span></p>
						<?php endif; ?>
						<div class="es-cta-row">
							<div class="es-mini" aria-hidden="true"><i></i><i></i><i></i></div>
							<a class="es-cta" href="<?php echo esc_url( $link ); ?>"><span><?php echo esc_html( $cta ); ?></span></a>
						</div>
					</div>
					<div class="es-layer es-vignette" aria-hidden="true"></div>
					<div class="es-layer es-grain" aria-hidden="true"></div>
				</section>
			</div>
		<?php elseif ( 'sun' === $template_key ) : ?>
			<div class="sb-box">
				<section class="sb is-pre" aria-label="<?php echo esc_attr( $aria ); ?>">
					<div class="sb-l sb-ambient" aria-hidden="true"></div>
					<div class="sb-sun" aria-hidden="true">
						<div class="sb-halo"></div>
						<canvas class="sb-disc"></canvas>
						<canvas class="sb-flare"></canvas>
					</div>
					<canvas class="sb-smoke-back" aria-hidden="true"></canvas>
					<div class="sb-floor" aria-hidden="true"></div>
					<div class="sb-panel" aria-hidden="true"></div>
					<svg class="sb-edge" viewBox="0 0 100 56.25" preserveAspectRatio="none" aria-hidden="true">
						<defs>
							<linearGradient id="<?php echo esc_attr( $uid ); ?>-sb" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0" stop-color="<?php echo esc_attr( $edge['from'] ); ?>" stop-opacity="0"/>
								<stop offset=".5" stop-color="<?php echo esc_attr( $edge['mid'] ); ?>" stop-opacity=".9"/>
								<stop offset="1" stop-color="<?php echo esc_attr( $edge['from'] ); ?>" stop-opacity="0"/>
							</linearGradient>
						</defs>
						<line x1="64" y1="0" x2="44" y2="56.25" stroke="<?php echo esc_attr( $edge['line'] ); ?>" stroke-width=".12" vector-effect="non-scaling-stroke"/>
						<line class="sb-pulse" x1="64" y1="0" x2="44" y2="56.25" stroke="url(#<?php echo esc_attr( $uid ); ?>-sb)" stroke-width="2" vector-effect="non-scaling-stroke" pathLength="100" stroke-dasharray="14 186" stroke-dashoffset="14" stroke-linecap="round"/>
					</svg>
					<div class="sb-chev" aria-hidden="true"><i></i><i></i><i></i></div>
					<img class="sb-man" src="<?php echo esc_url( extrasport_hero_banner_asset_uri( 'sun/img/man.webp' ) ); ?>" srcset="<?php echo esc_url( extrasport_hero_banner_asset_uri( 'sun/img/man.webp' ) ); ?> 1142w, <?php echo esc_url( extrasport_hero_banner_asset_uri( 'sun/img/man@2x.webp' ) ); ?> 2284w" sizes="(max-width:640px) 140vw, 62vw" decoding="async" alt="" width="2284" height="1310">
					<canvas class="sb-sparks" aria-hidden="true"></canvas>
					<div class="sb-text">
						<h2 class="sb-h"><span class="sb-line"><span><?php echo esc_html( $title_1 ); ?></span></span></h2>
						<?php if ( $subtitle_1 ) : ?>
							<p class="sb-sub"><span class="sb-line"><span><?php echo esc_html( $subtitle_1 ); ?></span></span></p>
						<?php endif; ?>
						<?php if ( $price ) : ?>
							<p class="sb-price"><span class="sb-line"><span><span class="pv"><span><?php echo esc_html( $price ); ?></span><small>₽</small></span></span></span></p>
						<?php endif; ?>
					</div>
					<div class="sb-cta-row">
						<div class="sb-mini" aria-hidden="true"><i></i><i></i><i></i></div>
						<a class="sb-cta" href="<?php echo esc_url( $link ); ?>"><span><?php echo esc_html( $cta ); ?></span>
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
					</div>
					<div class="sb-l sb-grain" aria-hidden="true"></div>
				</section>
			</div>
		<?php elseif ( 'swim' === $template_key ) : ?>
			<div class="sw-box">
				<section class="sw is-pre" aria-label="<?php echo esc_attr( $aria ); ?>">
					<canvas class="sw-water" aria-hidden="true"></canvas>
					<img class="sw-photo" src="<?php echo esc_url( extrasport_hero_banner_asset_uri( 'swim/img/pool.webp' ) ); ?>" decoding="async" alt="" width="2560" height="1428">
					<div class="sw-fade" aria-hidden="true"></div>
					<div class="sw-chev" aria-hidden="true"><i></i><i></i><i></i></div>
					<div class="sw-l sw-panel" aria-hidden="true"></div>
					<svg class="sw-edge" viewBox="0 0 100 56.25" preserveAspectRatio="none" aria-hidden="true">
						<defs>
							<linearGradient id="<?php echo esc_attr( $uid ); ?>-sw" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0" stop-color="<?php echo esc_attr( $edge['from'] ); ?>" stop-opacity="0"/>
								<stop offset=".5" stop-color="<?php echo esc_attr( $edge['mid'] ); ?>" stop-opacity=".9"/>
								<stop offset="1" stop-color="<?php echo esc_attr( $edge['from'] ); ?>" stop-opacity="0"/>
							</linearGradient>
						</defs>
						<line x1="64" y1="0" x2="44" y2="56.25" stroke="<?php echo esc_attr( $edge['line'] ); ?>" stroke-width=".12" vector-effect="non-scaling-stroke"/>
						<line class="sw-pulse" x1="64" y1="0" x2="44" y2="56.25" stroke="url(#<?php echo esc_attr( $uid ); ?>-sw)" stroke-width="2" vector-effect="non-scaling-stroke" pathLength="100" stroke-dasharray="14 186" stroke-dashoffset="14" stroke-linecap="round"/>
					</svg>
					<svg class="sw-rings" viewBox="0 0 100 56.25" aria-hidden="true">
						<circle cx="72" cy="12" r="2.2" stroke-width="1.2" opacity=".55"/>
						<circle class="sw-ring" cx="88" cy="18" r="6" stroke-width="1"/>
						<circle class="sw-ring" cx="88" cy="18" r="6" stroke-width="1"/>
						<circle class="sw-ring" cx="92" cy="46" r="10" stroke-width="1"/>
						<circle class="sw-ring" cx="92" cy="46" r="10" stroke-width="1"/>
					</svg>
					<canvas class="sw-drops" aria-hidden="true"></canvas>
					<div class="sw-text">
						<h2 class="sw-h"><span class="sw-line"><span><?php echo esc_html( $title_1 ); ?></span></span><?php if ( $title_2 ) : ?><span class="sw-line"><span><?php echo esc_html( $title_2 ); ?></span></span><?php endif; ?></h2>
						<?php if ( $subtitle_1 || $subtitle_2 ) : ?>
							<p class="sw-sub"><?php if ( $subtitle_1 ) : ?><span class="sw-line"><span><?php echo esc_html( $subtitle_1 ); ?></span></span><?php endif; ?><?php if ( $subtitle_2 ) : ?><span class="sw-line"><span><?php echo esc_html( $subtitle_2 ); ?></span></span><?php endif; ?></p>
						<?php endif; ?>
						<?php if ( $price ) : ?>
							<p class="sw-price"><span class="sw-line"><span><span class="pv"><span><?php echo esc_html( $price ); ?></span><small>₽</small></span></span></span></p>
						<?php endif; ?>
					</div>
					<div class="sw-cta-row">
						<div class="sw-mini" aria-hidden="true"><i></i><i></i><i></i></div>
						<a class="sw-cta" href="<?php echo esc_url( $link ); ?>"><span><?php echo esc_html( $cta ); ?></span>
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
							<span class="sw-cta-ring" aria-hidden="true"></span></a>
					</div>
				</section>
			</div>
		<?php else : ?>
			<div class="fl-box">
				<section class="fl is-pre" aria-label="<?php echo esc_attr( $aria ); ?>">
					<canvas class="fl-water" aria-hidden="true"></canvas>
					<img class="fl-photo" src="<?php echo esc_url( extrasport_hero_banner_asset_uri( 'pool/img/pool-float.webp' ) ); ?>" decoding="async" alt="" width="2560" height="1429">
					<img class="fl-mask" src="<?php echo esc_url( extrasport_hero_banner_asset_uri( 'pool/img/pool-mask.png' ) ); ?>" alt="" width="688" height="384">
					<div class="fl-fade" aria-hidden="true"></div>
					<div class="fl-l fl-panel" aria-hidden="true"></div>
					<div class="fl-l fl-dots" aria-hidden="true"></div>
					<div class="fl-text">
						<h2 class="fl-h"><span class="fl-line"><span><?php echo esc_html( $title_1 ); ?></span></span><?php if ( $title_2 ) : ?><span class="fl-line"><span class="big"><?php echo esc_html( $title_2 ); ?></span></span><?php endif; ?></h2>
						<?php if ( $price ) : ?>
							<p class="fl-price"><span class="fl-line"><span><span class="pv"><span><?php echo esc_html( $price ); ?></span><small>₽</small></span></span></span></p>
						<?php endif; ?>
					</div>
					<div class="fl-cta-row">
						<div class="fl-mini" aria-hidden="true"><i></i><i></i><i></i></div>
						<a class="fl-cta" href="<?php echo esc_url( $link ); ?>"><span><?php echo esc_html( $cta ); ?></span>
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
					</div>
				</section>
			</div>
		<?php endif; ?>
	</div>
	<?php
	unset( $img );
	return true;
}
