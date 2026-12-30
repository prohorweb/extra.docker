<?php
/**
 * Video hero section for inner pages
 *
 * @package ExtraSport
 */

$uri      = EXTRASPORT_URI;
$basename = $args['video'] ?? extrasport_get_service_clubs_video_basename();
?>

<section class="relative h-[40vh] min-h-[280px] w-full overflow-hidden bg-brand-dark md:h-[50vh]">
	<video muted loop playsinline preload="metadata" data-defer-video class="absolute inset-0 h-full w-full object-cover hidden md:block" aria-hidden="true">
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '.webm' ); ?>" type="video/webm" media="(min-width: 768px)">
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '.mp4' ); ?>" type="video/mp4" media="(min-width: 768px)">
	</video>
	<video muted loop playsinline preload="metadata" data-defer-video class="absolute inset-0 h-full w-full object-cover md:hidden" aria-hidden="true">
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '_mobile.webm' ); ?>" type="video/webm" media="(max-width: 767px)">
		<source src="<?php echo esc_url( $uri . '/assets/video/' . $basename . '_mobile.mp4' ); ?>" type="video/mp4" media="(max-width: 767px)">
	</video>
	<div class="absolute inset-0 bg-black/50" aria-hidden="true"></div>
</section>
