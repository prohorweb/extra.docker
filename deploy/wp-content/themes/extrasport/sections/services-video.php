<?php
/**
 * Front page services clubs video section.
 *
 * @package ExtraSport
 */

$uri      = $args['uri'] ?? EXTRASPORT_URI;
$basename = $args['video'] ?? extrasport_get_service_clubs_video_basename();
?>

<section id="services" class="page-section page-section--media page-section--services-video bg-brand-dark">
	<video class="hidden md:block" muted loop playsinline preload="none" data-defer-video>
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '.webm' ); ?>" type="video/webm" media="(min-width: 768px)">
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '.mp4' ); ?>" type="video/mp4" media="(min-width: 768px)">
	</video>
	<video class="block md:hidden" muted loop playsinline preload="none" data-defer-video>
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '_mobile.webm' ); ?>" type="video/webm" media="(max-width: 767px)">
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '_mobile.mp4' ); ?>" type="video/mp4" media="(max-width: 767px)">
	</video>
</section>
